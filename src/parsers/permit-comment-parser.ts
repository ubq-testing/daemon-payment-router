/**
 * Permit comment parsing utilities
 */

import type { ParsedPermitComment } from "../types/bridge";

// Character classes for regex patterns
const base64Chars = "[A-Za-z0-9+/=-]";
const usernameChars = "[a-zA-Z0-9]";
const usernameCharsWithHyphen = "[a-zA-Z0-9-]";

// Match URLs with claim parameter in both markdown (https://...) and HTML href="https://..." formats
const base64ClaimUrlRegex = new RegExp(`https:\\/\\/[^\\/]+\\/?\\?claim=(${base64Chars})+`, "gi");
const amountPatternRegex = /\[\s*(\d+(\.\d+)?)\s*[A-Z]+\s*\]/gi;
const githubUsernameRegex = new RegExp(`@(${usernameChars}(?:${usernameCharsWithHyphen}{0,37}${usernameChars})?)`, "gi");

/**
 * Parse payment comment to extract amounts, base64 permit strings, and usernames
 * Handles multiple permit claim links in a single comment
 */
export function parsePermitComment(body: string): ParsedPermitComment | null {
  // Reset regex lastIndex to ensure fresh matching
  base64ClaimUrlRegex.lastIndex = 0;
  amountPatternRegex.lastIndex = 0;
  githubUsernameRegex.lastIndex = 0;

  // Check if comment contains all required patterns
  const hasBase64 = base64ClaimUrlRegex.test(body);
  const hasAmount = amountPatternRegex.test(body);
  const hasUsername = githubUsernameRegex.test(body);

  if (!hasBase64 || !hasAmount || !hasUsername) {
    return null;
  }

  // Reset regex lastIndex again before extraction
  base64ClaimUrlRegex.lastIndex = 0;
  amountPatternRegex.lastIndex = 0;
  githubUsernameRegex.lastIndex = 0;

  // Extract all base64 strings from claim URLs
  const base64Strings: string[] = [];
  let base64Match: RegExpExecArray | null;
  while ((base64Match = base64ClaimUrlRegex.exec(body)) !== null) {
    if (base64Match[1]) {
      base64Strings.push(base64Match[1]);
    }
  }

  // Extract all amounts
  const amounts: number[] = [];
  let amountMatch: RegExpExecArray | null;
  while ((amountMatch = amountPatternRegex.exec(body)) !== null) {
    if (amountMatch[1]) {
      const amount = parseFloat(amountMatch[1]);
      if (!isNaN(amount)) {
        amounts.push(amount);
      }
    }
  }

  // Extract all usernames (without the @ symbol)
  const usernames: string[] = [];
  let usernameMatch: RegExpExecArray | null;
  while ((usernameMatch = githubUsernameRegex.exec(body)) !== null) {
    if (usernameMatch[1]) {
      usernames.push(usernameMatch[1]);
    }
  }

  // Return null if no valid data was extracted
  if (base64Strings.length === 0 || amounts.length === 0 || usernames.length === 0) {
    return null;
  }

  return {
    amounts,
    base64Strings,
    usernames,
  };
}
