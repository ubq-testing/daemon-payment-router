/**
 * Treasury private key management service
 */

import { decrypt, parseDecryptedPrivateKey } from "@ubiquity-os/permit-generation";
import type { Context } from "../types/context";

interface PrivateKeyValidationResult {
  allowed: boolean;
  key: string | null;
}

/**
 * Treasury service for managing and validating treasury private keys
 */
export class TreasuryService {
  /**
   * Get and validate treasury private key for the repository
   */
  async getTreasuryPrivateKey(context: Context<"issue_comment.created">): Promise<string> {
    const treasuryPrivateKeyEncrypted = context.config.evmPrivateEncrypted;
    if (!treasuryPrivateKeyEncrypted) {
      throw context.logger.error("Treasury private key not configured");
    }

    try {
      const decrypted = await decrypt(treasuryPrivateKeyEncrypted, String(context.env.X25519_PRIVATE_KEY));
      const parsed = parseDecryptedPrivateKey(decrypted);
      const { id: ownerId = null } = context.payload.repository.owner ?? {};
      const { id: repoId = null } = context.payload.repository ?? {};

      if (!ownerId || !repoId) {
        throw context.logger.error("Invalid owner or repository ID");
      }

      const validation = await this._validatePrivateKey(parsed, ownerId, repoId, context.logger);
      if (!validation.allowed || !validation.key) {
        throw context.logger.error("Treasury private key is not allowed for this organization/repository");
      }

      return this._normalizePrivateKey(validation.key);
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }
      throw context.logger.error("Failed to decrypt treasury private key", { e: error });
    }
  }

  /**
   * Validate private key is allowed for org/repo
   */
  private async _validatePrivateKey(
    privateKeyParsed: {
      privateKey: string | null;
      allowedOrganizationId: number | null;
      allowedRepositoryId: number | null;
    },
    githubContextOwnerId: number,
    githubContextRepositoryId: number,
    logger: Context["logger"]
  ): Promise<PrivateKeyValidationResult> {
    if (!privateKeyParsed.privateKey) {
      logger.error("Private key could not be decrypted");
      return { allowed: false, key: null };
    }

    // Format: PRIVATE_KEY:GITHUB_OWNER_ID
    if (privateKeyParsed.allowedOrganizationId && !privateKeyParsed.allowedRepositoryId) {
      if (privateKeyParsed.allowedOrganizationId !== githubContextOwnerId) {
        logger.info(`Current organization/user id ${githubContextOwnerId} is not allowed to use this private key`);
        return { allowed: false, key: null };
      }
      return { allowed: true, key: privateKeyParsed.privateKey };
    }

    // Format: PRIVATE_KEY:GITHUB_OWNER_ID:GITHUB_REPOSITORY_ID
    if (privateKeyParsed.allowedOrganizationId && privateKeyParsed.allowedRepositoryId) {
      if (privateKeyParsed.allowedOrganizationId !== githubContextOwnerId || privateKeyParsed.allowedRepositoryId !== githubContextRepositoryId) {
        logger.info(
          `Current organization/user id ${githubContextOwnerId} and repository id ${githubContextRepositoryId} are not allowed to use this private key`
        );
        return { allowed: false, key: null };
      }
      return { allowed: true, key: privateKeyParsed.privateKey };
    }

    logger.error("Invalid private key format");
    return { allowed: false, key: null };
  }

  /**
   * Normalize private key format (ensure 0x prefix)
   */
  private _normalizePrivateKey(key: string): string {
    if (!key.startsWith("0x")) {
      return "0x" + key;
    }
    return key;
  }
}
