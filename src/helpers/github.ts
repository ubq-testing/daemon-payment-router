/**
 * Parse GitHub URL to extract owner, repo, and issue number
 */
export function parseGitHubUrl(url: string): { owner: string; repo: string; issueNumber: number } | null {
  try {
    const parsedUrl = new URL(url);
    const pathParts = parsedUrl.pathname.split("/").filter((part) => part.length > 0);

    if (pathParts.length < 4) {
      return null;
    }

    const owner = pathParts[0];
    const repo = pathParts[1];
    const issueNumber = parseInt(pathParts[3], 10);

    if (isNaN(issueNumber)) {
      return null;
    }

    return { owner, repo, issueNumber };
  } catch {
    return null;
  }
}
