/**
 * GitHub comment service
 */

import type { Context } from "../types/context";
import type { BridgeStatus } from "../types/bridge";

/**
 * Get explorer URL for a transaction on a given chain
 */
function getExplorerUrl(chainId: number, txHash: string): string {
  return `https://blockscan.com/tx/${txHash}`;
}

/**
 * Build explorer URL with fallback for transactions
 */
function buildExplorerUrl(txHash: string, chainId?: number): string {
  if (chainId) {
    return getExplorerUrl(chainId, txHash);
  }
  return `https://blockscan.com/tx/${txHash}`;
}

/**
 * Build transaction link markdown
 */
function buildTransactionLink(label: string, txHash: string, explorerUrl: string): string {
  return `**${label} Transaction:** [${txHash}](${explorerUrl})`;
}

/**
 * Service for managing GitHub comments
 */
export class CommentService {
  constructor(private _context: Context<"issue_comment.created">) {}

  /**
   * Post initial bridge submission comment
   */
  async postBridgeSubmissionComment(requestHash: string): Promise<number> {
    const comment = await this._context.octokit.rest.issues.createComment({
      owner: this._context.payload.repository.owner.login,
      repo: this._context.payload.repository.name,
      issue_number: this._context.payload.issue.number,
      body: `🔄 Bridge transaction submitted successfully!

**Request Hash:** \`${requestHash}\`

We'll update this comment when the bridge transaction completes.`,
    });

    return comment.data.id;
  }

  /**
   * Update comment with bridge status
   */
  async updateBridgeStatusComment(
    commentId: number,
    requestHash: string,
    status: BridgeStatus,
    recipientUsername: string,
    originChainId?: number,
    destinationChainId?: number
  ): Promise<void> {
    const body = this._buildStatusCommentBody(requestHash, status, recipientUsername, originChainId, destinationChainId);

    await this._context.octokit.rest.issues.updateComment({
      owner: this._context.payload.repository.owner.login,
      repo: this._context.payload.repository.name,
      comment_id: commentId,
      body,
    });
  }

  /**
   * Build the comment body based on bridge status
   */
  private _buildStatusCommentBody(
    requestHash: string,
    status: BridgeStatus,
    recipientUsername: string,
    originChainId?: number,
    destinationChainId?: number
  ): string {
    switch (status.status) {
      case "completed":
        return this._buildCompletedComment(requestHash, status, recipientUsername, originChainId, destinationChainId);
      case "failed":
        return this._buildFailedComment(requestHash, status, recipientUsername, originChainId);
      case "expired":
        return this._buildExpiredComment(requestHash, status, recipientUsername, originChainId);
      default:
        return this._buildTimeoutComment(requestHash, recipientUsername);
    }
  }

  /**
   * Build comment body for completed bridge
   */
  private _buildCompletedComment(
    requestHash: string,
    status: BridgeStatus,
    recipientUsername: string,
    originChainId?: number,
    destinationChainId?: number
  ): string {
    let body = `✅ Bridge completed successfully!

@${recipientUsername} Your bridge transaction has been completed.

**Request Hash:** \`${requestHash}\``;

    if (status.originTxHash) {
      const originUrl = buildExplorerUrl(status.originTxHash, originChainId);
      body += `\n${buildTransactionLink("Origin", status.originTxHash, originUrl)}`;
    }

    if (status.destinationTxHash) {
      const destinationUrl = buildExplorerUrl(status.destinationTxHash, destinationChainId);
      body += `\n${buildTransactionLink("Destination", status.destinationTxHash, destinationUrl)}`;
    }

    body += "\n\nThe funds have been successfully bridged to the destination chain.";
    return body;
  }

  /**
   * Build comment body for failed bridge
   */
  private _buildFailedComment(requestHash: string, status: BridgeStatus, recipientUsername: string, originChainId?: number): string {
    let body = `❌ Bridge transaction failed.

@${recipientUsername} The bridge transaction has failed.

**Request Hash:** \`${requestHash}\`
**Error:** ${status.error || "Unknown error"}`;

    if (status.originTxHash) {
      const originUrl = buildExplorerUrl(status.originTxHash, originChainId);
      body += `\n${buildTransactionLink("Origin", status.originTxHash, originUrl)}`;
    }

    body += "\n\nPlease contact support if you need assistance.";
    return body;
  }

  /**
   * Build comment body for expired bridge
   */
  private _buildExpiredComment(requestHash: string, status: BridgeStatus, recipientUsername: string, originChainId?: number): string {
    let body = `❌ Bridge transaction expired.

@${recipientUsername} The bridge transaction has expired.

**Request Hash:** \`${requestHash}\`
**Error:** ${status.error || "Transaction expired"}`;

    if (status.originTxHash) {
      const originUrl = buildExplorerUrl(status.originTxHash, originChainId);
      body += `\n${buildTransactionLink("Origin", status.originTxHash, originUrl)}`;
    }

    return body;
  }

  /**
   * Build comment body for timeout
   */
  private _buildTimeoutComment(requestHash: string, recipientUsername: string): string {
    return `⏱️ Bridge monitoring timeout.

@${recipientUsername} The bridge transaction is still in progress after monitoring timeout.

**Request Hash:** \`${requestHash}\`

Please check the transaction status manually. The bridge may still complete successfully.`;
  }

  /**
   * Post permit payout comment
   */
  async postPermitComment(issueNumber: number, commentBody: string): Promise<void> {
    await this._context.octokit.rest.issues.createComment({
      owner: this._context.payload.repository.owner.login,
      repo: this._context.payload.repository.name,
      issue_number: issueNumber,
      body: commentBody,
    });
  }
}
