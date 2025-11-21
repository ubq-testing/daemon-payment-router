/**
 * Signature service for signing typed data
 */

import { privateKeyToAccount } from "viem/accounts";
import type { AutoRouteSignTypedData } from "../types/bridge";

/**
 * Service for signing typed data
 */
export class SignatureService {
  /**
   * Sign typed data using viem account
   */
  async signTypedData(signTypedData: AutoRouteSignTypedData, privateKey: string): Promise<string> {
    const account = privateKeyToAccount(privateKey as `0x${string}`);

    return await account.signTypedData({
      types: signTypedData.types as unknown,
      primaryType: "PermitWitnessTransferFrom",
      message: signTypedData.values,
      domain: signTypedData.domain as unknown,
    });
  }
}
