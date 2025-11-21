/**
 * Bridge-related type definitions
 */

export interface ParsedBridgeCommand {
  chain: string;
  tokenToReceive: string;
  optionalAddress?: string;
}

export interface AutoRouteApprovalData {
  tokenAddress: string;
  spenderAddress: string;
  amount: string;
  userAddress: string;
}

export interface AutoRouteSignTypedData {
  domain: unknown;
  types: unknown;
  values: { witness?: unknown };
}

export interface AutoRoute {
  quoteId: string;
  requestType: string;
  signTypedData?: AutoRouteSignTypedData;
  approvalData?: AutoRouteApprovalData;
}

export interface PermitReward {
  tokenAddress: string;
  beneficiary: string;
  nonce: bigint;
  deadline: bigint;
  owner: string;
  signature: string;
  amount: string;
  networkId: number;
}

export interface ParsedPermitComment {
  amounts: number[];
  base64Strings: string[];
  usernames: string[];
}

export interface BridgeStatus {
  status: "completed" | "failed" | "timeout" | "expired";
  originTxHash?: string;
  destinationTxHash?: string;
  error?: string;
}

export interface BridgeResult {
  requestHash: string;
  status: BridgeStatus;
}

export interface ChainInfo {
  chainId: number;
  chainName: string;
}
