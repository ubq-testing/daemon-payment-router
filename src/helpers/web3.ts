import { createPublicClient, createWalletClient, http, getAddress as viemGetAddress, type Address as ViemAddress, type Chain } from "viem";

export type Address = ViemAddress;
import { privateKeyToAccount } from "viem/accounts";
import { Context } from "../types";

/**
 * Get RPC URL for a chain
 * Uses permit2-rpc-proxy like conversation-rewards
 */
export function getRpcUrl(chainId: number): string {
  return `https://permit2-rpc-proxy.deno.dev/${chainId}`;
}

/**
 * Get viem chain configuration for a chain ID
 */
export async function getViemChain(chainName: string, context: Context): Promise<Chain> {
  if (!chainName) {
    throw new Error("Chain Name is required");
  }

  let chain: Chain;

  try {
    const chains = await import(`viem/chains`);
    chain = chains[chainName.toLowerCase() as keyof typeof chains] as Chain;
    if (!chain) {
      context.logger.error("Chain not found", { chainName });
      throw new Error(`Chain ${chainName} not found`);
    }
    return chain;
  } catch (error) {
    context.logger.error("Failed to get viem chain", { chainName, err: error instanceof Error ? error.message : String(error) });
    throw error;
  }
}

/**
 * Create a viem wallet client from private key
 */
export async function createWalletClientFromPrivateKey(privateKey: string, chainName: string, context: Context) {
  const account = privateKeyToAccount(privateKey as `0x${string}`);
  const chain = await getViemChain(chainName, context);
  const transport = http(getRpcUrl(chain.id));

  return createWalletClient({
    account,
    chain,
    transport,
  });
}

/**
 * Create a viem public client for reading chain data
 */
export async function createPublicClientForChain(chainName: string, context: Context) {
  const chain = await getViemChain(chainName, context);
  const transport = http(getRpcUrl(chain.id));

  return createPublicClient({
    chain,
    transport,
  });
}

/**
 * Validate EVM address format
 */
export function isValidAddress(address: string): address is Address {
  return /^0x[a-fA-F0-9]{40}$/.test(address);
}

/**
 * Get checksummed address using viem
 */
export function getAddress(address: string): Address {
  if (!isValidAddress(address)) {
    throw new Error(`Invalid address format: ${address}`);
  }
  return viemGetAddress(address as Address);
}
