/**
 * Handler for /bridge command
 */

import type { Context } from "../types/context";
import { parseGitHubUrl } from "../helpers/github";
import { parseBridgeCommand } from "../parsers/command-parser";
import { BungeeClient } from "../routing/bungee-client";
import { BridgeService } from "../services/bridge-service";
import { PermitExtractionService } from "../services/permit-extraction-service";
import { TreasuryService } from "../services/treasury-service";

export async function handleBridgeCommand(context: Context<"issue_comment.created">): Promise<void> {
  if (!context.adapters) {
    throw context.logger.error("Supabase adapters not initialized");
  }

  const commentBody = context.payload.comment.body;

  // Parse bridge command
  const parsed = parseBridgeCommand(commentBody);
  if (!parsed) {
    context.logger.info("Not a bridge command, ignoring");
    return;
  }

  // Extract context data
  const { login: sender = null, id: senderId = null } = context.payload.comment.user ?? {};
  const { login: organization = null, id: ownerId = null } = context.payload.repository.owner ?? {};
  const { id: repoId = null, name: repo = null } = context.payload.repository ?? {};
  const { html_url: issueUrl = null } = context.payload.issue ?? {};

  if (!sender || !senderId || !ownerId || !repoId || !repo || !issueUrl || !organization) {
    throw context.logger.error("Invalid sender, owner, repository, or issue URL");
  }

  const issueParams = parseGitHubUrl(issueUrl);
  if (!issueParams) {
    throw context.logger.error("Invalid issue URL");
  }

  // Get sender wallet
  const senderWallet = await context.adapters.supabase.user.getWalletByUserId(senderId, issueParams.issueNumber);
  if (!senderWallet) {
    throw context.logger.error("Sender wallet not found");
  }

  // Extract permit rewards from comments
  const permitExtractionService = new PermitExtractionService(context);
  const permitRewards = await permitExtractionService.extractPermitRewards(organization, repo, issueParams.issueNumber);

  if (permitRewards.length === 0) {
    throw context.logger.error("No permit rewards found");
  }

  // Find permit reward for sender's wallet
  const permitReward = permitExtractionService.findPermitRewardForWallet(permitRewards, senderWallet);
  if (!permitReward) {
    throw context.logger.error("Original permit reward not found for sender wallet");
  }

  context.logger.info("Found permit reward for bridge", {
    tokenAddress: permitReward.tokenAddress,
    beneficiary: permitReward.beneficiary,
    nonce: permitReward.nonce.toString(),
    deadline: permitReward.deadline.toString(),
    amount: permitReward.amount,
    networkId: permitReward.networkId,
  });

  // Get treasury private key
  const treasuryService = new TreasuryService();
  const treasuryPrivateKey = await treasuryService.getTreasuryPrivateKey(context);

  // Initialize services
  const bungeeClient = new BungeeClient(context.config.bungeeApiKey);
  const bridgeService = new BridgeService(context, bungeeClient);

  // Execute bridge flow
  const result = await bridgeService.executeBridgeFlow({
    permitReward,
    destinationChainName: parsed.chain,
    tokenToReceive: parsed.tokenToReceive,
    treasuryPrivateKey,
    maxSlippage: context.config.maxSlippage?.toString(),
    optionalAddress: parsed.optionalAddress,
  });

  // Log result
  context.logger.info("Bridge command completed", {
    requestHash: result.requestHash,
    status: result.status.status,
    originTxHash: result.status.originTxHash,
    destinationTxHash: result.status.destinationTxHash,
    err: result.status.error,
  });

  // Log status details
  if (result.status.status === "completed") {
    context.logger.info("Bridge completed successfully", {
      requestHash: result.requestHash,
      originTxHash: result.status.originTxHash,
      destinationTxHash: result.status.destinationTxHash,
    });
  } else if (result.status.status === "failed") {
    context.logger.error("Bridge failed", {
      requestHash: result.requestHash,
      err: result.status.error,
      originTxHash: result.status.originTxHash,
    });
  } else if (result.status.status === "timeout") {
    context.logger.warn("Bridge monitoring timeout", {
      requestHash: result.requestHash,
      err: result.status.error,
    });
  }
}
