/**
 * Token approval service
 */

import type { Address } from "../helpers/web3";
import { createPublicClientForChain, createWalletClientFromPrivateKey } from "../helpers/web3";
import type { Context } from "../types/context";
import type { AutoRouteApprovalData } from "../types/bridge";

const ERC20_ABI = [
  {
    inputs: [
      { name: "owner", type: "address" },
      { name: "spender", type: "address" },
    ],
    name: "allowance",
    outputs: [{ name: "", type: "uint256" }], // eslint-disable-line @ubiquity-os/no-empty-strings
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [
      { name: "spender", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    name: "approve",
    outputs: [{ name: "", type: "bool" }], // eslint-disable-line @ubiquity-os/no-empty-strings
    stateMutability: "nonpayable",
    type: "function",
  },
] as const;

const PERMIT2_ADDRESS = "0x000000000022D473030F116dDEE9F6B43aC78BA3";

/**
 * Service for handling token approvals
 */
export class ApprovalService {
  /**
   * Check and handle token approvals for Permit2
   */
  async checkAndApproveToken(
    context: Context,
    approvalData: AutoRouteApprovalData | null | undefined,
    chainName: string,
    treasuryPrivateKey: string
  ): Promise<void> {
    const { logger } = context;
    if (!approvalData || !approvalData.tokenAddress) {
      logger.info("No approval data found or required");
      return;
    }

    logger.info("Checking token approval...");

    try {
      const publicClient = await createPublicClientForChain(chainName, context);
      const walletClient = await createWalletClientFromPrivateKey(treasuryPrivateKey, chainName, context);

      // Fall back to known Permit2 address if spenderAddress is "0"
      const spenderAddress = approvalData.spenderAddress === "0" ? PERMIT2_ADDRESS : approvalData.spenderAddress;

      const currentAllowance = await publicClient.readContract({
        address: approvalData.tokenAddress as Address,
        abi: ERC20_ABI,
        functionName: "allowance",
        args: [approvalData.userAddress as Address, spenderAddress as Address],
      });

      logger.info(`Current allowance: ${currentAllowance}, Required: ${approvalData.amount}`);

      // Check if approval is needed
      if (BigInt(currentAllowance) >= BigInt(approvalData.amount)) {
        logger.info("Sufficient allowance already exists");
        return;
      }

      logger.info("Insufficient allowance. Approving tokens...");

      // Send approval transaction
      const hash = await walletClient.writeContract({
        address: approvalData.tokenAddress as Address,
        abi: ERC20_ABI,
        functionName: "approve",
        args: [spenderAddress as Address, BigInt(approvalData.amount)],
      });

      logger.info(`Approval transaction sent: ${hash}`);

      // Wait for transaction to be mined
      const receipt = await publicClient.waitForTransactionReceipt({ hash });
      logger.info(`Approval confirmed in block ${receipt.blockNumber}`);
    } catch (error) {
      logger.error("Error in approval process", { e: error });
      throw error;
    }
  }
}
