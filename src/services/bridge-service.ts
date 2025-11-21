/**
 * Bridge execution service
 */

import { getAddress, createWalletClientFromPrivateKey } from "../helpers/web3";
import { invalidateNonce, isNonceClaimed } from "../helpers/permit2";
import { BungeeClient } from "../routing/bungee-client";
import type { Context } from "../types/context";
import type { AutoRoute, BridgeResult, BridgeStatus, PermitReward } from "../types/bridge";
import { ApprovalService } from "./approval-service";
import { ChainService } from "./chain-service";
import { CommentService } from "./comment-service";
import { SignatureService } from "./signature-service";

interface BridgeFlowParams {
  permitReward: PermitReward;
  destinationChainName: string;
  tokenToReceive: string;
  treasuryPrivateKey: string;
  maxSlippage?: string;
  optionalAddress?: string;
}

/**
 * Service for executing bridge operations
 */
export class BridgeService {
  private _chainService: ChainService;
  private _approvalService: ApprovalService;
  private _signatureService: SignatureService;
  private _commentService: CommentService;

  constructor(
    private _context: Context<"issue_comment.created">,
    private _bungeeClient: BungeeClient
  ) {
    this._chainService = new ChainService(this._bungeeClient);
    this._approvalService = new ApprovalService();
    this._signatureService = new SignatureService();
    this._commentService = new CommentService(this._context);
  }

  /**
   * Execute the complete bridge flow
   */
  async executeBridgeFlow(params: BridgeFlowParams): Promise<BridgeResult> {
    const { permitReward, destinationChainName, tokenToReceive, optionalAddress, treasuryPrivateKey, maxSlippage } = params;
    const { tokenAddress, beneficiary, nonce, owner, amount, networkId: originalNetworkId } = permitReward;
    const permitSigner = getAddress(owner);

    // 1. Resolve chain information
    const [originalChain, destinationChain] = await Promise.all([
      this._chainService.resolveChainInfo(originalNetworkId),
      this._chainService.resolveChainInfo(destinationChainName),
    ]);

    // 2. Find destination token
    const destinationToken = await this._chainService.findDestinationToken(destinationChain.chainId, tokenToReceive);

    // 3. Validate permit hasn't been claimed
    const isClaimed = await isNonceClaimed({
      ownerAddress: permitSigner,
      nonce: nonce.toString(),
      chainName: originalChain.chainName,
    });

    if (isClaimed) {
      throw this._context.logger.error("Permit has already been claimed and cannot be bridged");
    }

    // 4. Verify the treasury private key matches the permit owner
    const walletClient = await createWalletClientFromPrivateKey(treasuryPrivateKey, destinationChain.chainName, this._context);
    if (walletClient.account.address.toLowerCase() !== permitSigner.toLowerCase()) {
      throw this._context.logger.error(`Treasury address ${walletClient.account.address} does not match permit owner ${permitSigner}`);
    }

    // 5. Get quote from Bungee API
    this._context.logger.info("Getting Bungee quote", {
      originChainId: originalNetworkId,
      destinationChainId: destinationChain.chainId,
      inputToken: tokenAddress,
      outputToken: destinationToken.address,
      inputAmount: amount,
    });

    const quoteResponse = await this._bungeeClient.getQuote({
      required: {
        userAddress: walletClient.account.address,
        destinationChainId: destinationChain.chainId,
        inputAmount: amount.toString(),
        inputToken: tokenAddress,
        originChainId: originalNetworkId,
        outputToken: destinationToken.address,
        receiverAddress: optionalAddress ? optionalAddress : beneficiary,
      },
      optional: {
        slippage: maxSlippage,
      },
    });

    // 6. Extract and validate autoRoute from quote response
    const autoRoute = this._extractAutoRoute(quoteResponse);

    this._context.logger.info("Quote received", {
      quoteId: autoRoute.quoteId,
      requestType: autoRoute.requestType,
    });

    // 7. Check and handle token approvals if needed
    if (autoRoute.approvalData) {
      this._context.logger.info("Checking and handling token approvals if needed", {
        approvalData: autoRoute.approvalData,
        chainName: originalChain.chainName,
      });
      await this._approvalService.checkAndApproveToken(this._context, autoRoute.approvalData, originalChain.chainName, treasuryPrivateKey);
    }

    // 8. Sign typed data if present
    if (!autoRoute.signTypedData) {
      throw this._context.logger.error("No signTypedData available in autoRoute");
    }

    const witness = autoRoute.signTypedData.values.witness;
    if (!witness) {
      throw this._context.logger.error("No witness found in signTypedData.values");
    }

    // 9. Invalidate the nonce
    await invalidateNonce({
      ownerAddress: permitSigner,
      nonce: nonce.toString(),
      chainName: originalChain.chainName,
      privateKey: treasuryPrivateKey,
    });

    this._context.logger.info("Signing typed data...");
    const userSignature = await this._signatureService.signTypedData(autoRoute.signTypedData, treasuryPrivateKey);

    // 10. Submit the signed request
    this._context.logger.info("Submitting signed request...");
    const submitResult = await this._bungeeClient.submitSignedRequest({
      requestType: autoRoute.requestType,
      request: witness,
      userSignature,
      quoteId: autoRoute.quoteId,
    });

    this._context.logger.info("Bridge request submitted", {
      requestHash: submitResult.result.requestHash,
      requestType: submitResult.result.requestType,
    });

    // 11. Post initial comment
    const commentId = await this._commentService.postBridgeSubmissionComment(submitResult.result.requestHash);

    // 12. Poll for bridge completion status
    const recipientUsername = this._context.payload.comment.user?.login ?? "";
    const statusResult = await this._pollBridgeStatus(submitResult.result.requestHash, originalNetworkId, destinationChain.chainId);

    // 13. Update comment with final status
    await this._commentService.updateBridgeStatusComment(
      commentId,
      submitResult.result.requestHash,
      statusResult,
      recipientUsername,
      originalChain.chainId,
      destinationChain.chainId
    );

    return {
      requestHash: submitResult.result.requestHash,
      status: statusResult,
    };
  }

  /**
   * Extract and validate autoRoute from Bungee quote response
   */
  private _extractAutoRoute(quoteResponse: unknown): AutoRoute {
    const quoteResult = quoteResponse as { autoRoute: unknown; [key: string]: unknown };
    if (!quoteResult.autoRoute) {
      throw new Error("No autoRoute available in quote response");
    }
    return quoteResult.autoRoute as AutoRoute;
  }

  /**
   * Poll bridge status until completion, failure, or timeout
   */
  private async _pollBridgeStatus(requestHash: string, originChainId: number, destinationChainId: number): Promise<BridgeStatus> {
    const maxAttempts = 120; // 10 minutes max
    const pollInterval = 30000; // 30 seconds

    this._context.logger.info("Starting bridge status polling", {
      requestHash,
      originChainId,
      destinationChainId,
      maxAttempts,
      pollInterval,
    });

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        const statusResponse = await this._bungeeClient.getStatusByRequestHash(requestHash);

        if (!statusResponse.success || !statusResponse.result || statusResponse.result.length === 0) {
          this._context.logger.warn("Status response invalid, continuing to poll", {
            attempt,
            statusResponse,
          });
          await this._sleep(pollInterval);
          continue;
        }

        const statusItem = statusResponse.result[0];
        const { originData, destinationData } = statusItem;

        // Check for completion
        if (destinationData.status === "COMPLETED" && destinationData.txHash) {
          this._context.logger.info("Bridge completed successfully", {
            requestHash,
            originTxHash: originData.txHash,
            destinationTxHash: destinationData.txHash,
          });

          return {
            status: "completed",
            originTxHash: originData.txHash,
            destinationTxHash: destinationData.txHash,
          };
        }

        // Check for failure
        if (originData.status === "FAILED" || destinationData.status === "FAILED") {
          this._context.logger.error("Bridge transaction failed", {
            requestHash,
            originStatus: originData.status,
            destinationStatus: destinationData.status,
            originTxHash: originData.txHash,
          });

          return {
            status: "failed",
            originTxHash: originData.txHash,
            error: `Bridge failed: Origin ${originData.status}, Destination ${destinationData.status}`,
          };
        }

        // Check for expiration
        if (originData.status === "EXPIRED" || destinationData.status === "EXPIRED") {
          this._context.logger.error("Bridge transaction expired", {
            requestHash,
            originStatus: originData.status,
            destinationStatus: destinationData.status,
            originTxHash: originData.txHash,
          });

          return {
            status: "expired",
            originTxHash: originData.txHash,
            destinationTxHash: destinationData.txHash,
          };
        }

        await this._sleep(pollInterval);
      } catch (error) {
        this._context.logger.error("Error checking bridge status", {
          e: error,
          attempt,
          requestHash,
        });
        // Continue polling on error (might be transient)
        await this._sleep(pollInterval);
      }
    }

    // Timeout
    this._context.logger.error("Bridge monitoring timeout", {
      requestHash,
      maxAttempts,
    });

    return {
      status: "timeout",
      error: "Bridge monitoring timeout - transaction may still be in progress",
    };
  }

  private _sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
