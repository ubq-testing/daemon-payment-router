/**
 * Permit extraction service for extracting permits from GitHub comments
 */

import { decodePermits } from "@ubiquity-os/permit-generation";
import type { Context } from "../types/context";
import { parsePermitComment } from "../parsers/permit-comment-parser";
import type { PermitReward } from "../types/bridge";

interface PermitRewardWithMetadata {
  usernames: string[];
  results: unknown[];
  amounts: number[];
  comment: { created_at: string };
}

/**
 * Service for extracting permits from GitHub issue comments
 */
export class PermitExtractionService {
  constructor(private _context: Context<"issue_comment.created">) {}

  /**
   * Extract permit rewards from issue comments
   */
  async extractPermitRewards(organization: string, repo: string, issueNumber: number): Promise<PermitRewardWithMetadata[]> {
    const comments = await this._context.octokit.paginate(this._context.octokit.rest.issues.listComments, {
      owner: organization,
      repo,
      issue_number: issueNumber,
    });

    return comments
      .filter((comment) => comment.user?.type === "Bot" && comment.body)
      .map((comment) => {
        if (!comment.body) {
          return null;
        }

        const parsedPermitComment = parsePermitComment(comment.body);
        if (!parsedPermitComment) {
          return null;
        }

        // Decode all base64 permit strings
        const results = [];
        for (const base64String of parsedPermitComment.base64Strings) {
          try {
            results.push(...decodePermits(base64String));
          } catch (error) {
            this._context.logger.warn("Failed to decode permit", { base64String, e: error });
          }
        }

        return {
          usernames: parsedPermitComment.usernames,
          results,
          amounts: parsedPermitComment.amounts,
          comment: { created_at: comment.created_at },
        };
      })
      .filter((permit): permit is PermitRewardWithMetadata => !!permit)
      .sort((a, b) => new Date(b.comment.created_at).getTime() - new Date(a.comment.created_at).getTime());
  }

  /**
   * Find permit reward for a specific wallet address
   */
  findPermitRewardForWallet(permitRewards: PermitRewardWithMetadata[], walletAddress: string): PermitReward | null {
    if (permitRewards.length === 0) {
      return null;
    }

    const permitReward = permitRewards[0];
    if (!permitReward) {
      return null;
    }

    const results = permitReward.results.map((r) => ({
      tokenAddress: r.tokenAddress,
      beneficiary: r.beneficiary,
      nonce: r.nonce,
      deadline: r.deadline,
      owner: r.owner,
      signature: r.signature,
      amount: r.amount,
      networkId: r.networkId,
    }));

    const originalPermitReward = results.find((r) => r.beneficiary.toLowerCase() === walletAddress.toLowerCase());
    if (!originalPermitReward) {
      return null;
    }

    // Convert to PermitReward format
    return {
      tokenAddress: originalPermitReward.tokenAddress,
      beneficiary: originalPermitReward.beneficiary,
      nonce: typeof originalPermitReward.nonce === "bigint" ? originalPermitReward.nonce : BigInt(originalPermitReward.nonce.toString()),
      deadline: typeof originalPermitReward.deadline === "bigint" ? originalPermitReward.deadline : BigInt(originalPermitReward.deadline.toString()),
      owner: originalPermitReward.owner,
      signature: originalPermitReward.signature,
      amount: typeof originalPermitReward.amount === "string" ? originalPermitReward.amount : originalPermitReward.amount.toString(),
      networkId: originalPermitReward.networkId,
    };
  }
}
