/**
 * Chain and token resolution service
 */

import { BungeeClient } from "../routing/bungee-client";
import type { ChainInfo as BungeeChainInfo } from "../types/bungee";
import type { ChainInfo } from "../types/bridge";

/**
 * Service for resolving chain information and finding tokens
 */
export class ChainService {
  private _supportedChainsCache: BungeeChainInfo[] | null = null;

  constructor(private _bungeeClient: BungeeClient) {}

  /**
   * Get supported chains (cached)
   */
  async getSupportedChains(): Promise<BungeeChainInfo[]> {
    if (this._supportedChainsCache === null) {
      this._supportedChainsCache = await this._bungeeClient.getSupportedChains();
    }
    return this._supportedChainsCache;
  }

  /**
   * Resolve chain information from chain name or ID
   */
  async resolveChainInfo(chainNameOrId: string | number): Promise<ChainInfo> {
    const chains = await this.getSupportedChains();

    if (typeof chainNameOrId === "number") {
      const chain = chains.find((c) => c.chainId === chainNameOrId);
      if (!chain) {
        throw new Error(`Chain with ID ${chainNameOrId} not found`);
      }
      return { chainId: chain.chainId, chainName: chain.name };
    }

    const normalized = chainNameOrId.toLowerCase().trim();
    const chain = chains.find((c) => c.name.toLowerCase() === normalized);
    if (!chain) {
      throw new Error(`Chain "${chainNameOrId}" not found`);
    }
    return { chainId: chain.chainId, chainName: chain.name };
  }

  /**
   * Find destination token by symbol on the destination chain
   */
  async findDestinationToken(destinationChainId: number, tokenSymbol: string) {
    const tokenList = await this._bungeeClient.getTokenList(destinationChainId);
    const token = tokenList.find((t) => t.symbol.toUpperCase() === tokenSymbol.toUpperCase());

    if (!token) {
      throw new Error(`Token ${tokenSymbol} not found on destination chain ${destinationChainId}`);
    }

    if (token.chainId !== destinationChainId) {
      throw new Error(`Token ${tokenSymbol} is not on the destination chain ${destinationChainId}`);
    }

    return token;
  }
}
