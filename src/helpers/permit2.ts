import { PublicClient, type Address } from "viem";
import { PERMIT2_ADDRESS, NEW_PERMIT2_ADDRESS } from "../types/permit2";
import { createWalletClientFromPrivateKey, createPublicClientForChain } from "./web3";
import permit2Abi from "../abi/permit2.json" with { type: "json" };
import { BigNumberish } from "../adapters/supabase/permits";

/**
 * Check if the new Permit2 contract exists on the chain
 * by attempting to read from it
 */
async function isNewPermit2AddressOnChain(client: PublicClient): Promise<boolean> {
  try {
    // Try to read from the contract to verify it exists
    // Using a simple read with address(0) and wordPos 0 as a test
    await client.readContract({
      address: NEW_PERMIT2_ADDRESS as Address,
      abi: permit2Abi,
      functionName: "nonceBitmap",
      args: ["0x0000000000000000000000000000000000000000" as Address, 0n],
    });
    return true;
  } catch {
    // Contract doesn't exist or is not accessible on this chain
    return false;
  }
}

/**
 * Get the appropriate Permit2 address for the chain
 * Tries the new address first, falls back to the original if it doesn't exist
 */
async function getPermit2Address(client: PublicClient): Promise<Address> {
  const isNewContractAvailable = await isNewPermit2AddressOnChain(client);
  return (isNewContractAvailable ? NEW_PERMIT2_ADDRESS : PERMIT2_ADDRESS) as Address;
}

/**
 * Check if a permit nonce has been claimed on Permit2
 */
export async function isNonceClaimed({ ownerAddress, nonce, chainName }: { ownerAddress: Address; nonce: BigNumberish; chainName: string }): Promise<boolean> {
  const publicClient = await createPublicClientForChain(chainName);
  const nonceBigInt = BigInt(nonce);

  // Calculate wordPos and bitPos from nonce
  // wordPos is the first 248 bits of the nonce
  const wordPos = nonceBigInt >> 8n;
  // bitPos is the last 8 bits of the nonce
  const bitPos = Number(nonceBigInt & 0xffn);

  // Get the appropriate Permit2 address (new if available, otherwise original)
  const permit2Address = await getPermit2Address(publicClient);

  try {
    const bitmap = (await publicClient.readContract({
      address: permit2Address,
      abi: permit2Abi,
      functionName: "nonceBitmap",
      args: [ownerAddress, wordPos],
    })) as bigint;

    const bit = 1n << BigInt(bitPos);
    const flipped = bitmap ^ bit;
    return (bit & flipped) === 0n;
  } catch (error) {
    throw new Error(`Failed to check nonce claim status: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Invalidate a nonce on Permit2 contract using invalidateUnorderedNonces
 * This sets the bit in the nonceBitmap to mark it as used
 */
export async function invalidateNonce({
  ownerAddress,
  nonce,
  chainName,
  privateKey,
}: {
  ownerAddress: Address;
  nonce: BigNumberish;
  chainName: string;
  privateKey: string;
}): Promise<string> {
  const nonceBigInt = BigInt(nonce);
  // Calculate wordPos and bitPos from nonce
  const wordPos = nonceBigInt >> 8n;
  const bitPos = Number(nonceBigInt & 0xffn);
  const mask = 1n << BigInt(bitPos);

  const walletClient = await createWalletClientFromPrivateKey(privateKey, chainName);
  const publicClient = await createPublicClientForChain(chainName);

  // Verify the wallet address matches the owner
  if (walletClient.account.address.toLowerCase() !== ownerAddress.toLowerCase()) {
    throw new Error(`Wallet address ${walletClient.account.address} does not match permit owner ${ownerAddress}`);
  }

  // Get the appropriate Permit2 address (new if available, otherwise original)
  const permit2Address = await getPermit2Address(publicClient);

  try {
    return await walletClient.writeContract({
      address: permit2Address,
      abi: permit2Abi,
      functionName: "invalidateUnorderedNonces",
      args: [wordPos, mask],
    });
  } catch (error) {
    throw new Error(`Failed to invalidate nonce on Permit2: ${error instanceof Error ? error.message : String(error)}`);
  }
}
