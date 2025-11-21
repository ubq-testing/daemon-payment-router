/**
 * Command parsing utilities
 */

import type { ParsedBridgeCommand } from "../types/bridge";

/**
 * Parse /bridge command from comment body
 * Syntax: /bridge <chain> <tokenToReceive> [optionalAddress]
 */
export function parseBridgeCommand(body: string): ParsedBridgeCommand | null {
  const trimmed = body.trim();
  if (!trimmed.toLowerCase().startsWith("/bridge")) {
    return null;
  }

  const parts = trimmed.split(/\s+/).filter((part) => part.length > 0);
  if (parts.length < 3) {
    return null; // Need at least: /bridge chain token
  }

  const chain = parts[1];
  const tokenToReceive = parts[2].toUpperCase();
  const optionalAddress = parts[3] || undefined;

  return {
    chain,
    tokenToReceive,
    optionalAddress,
  };
}
