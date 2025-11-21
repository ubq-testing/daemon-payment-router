import type { SupabaseClient } from "@supabase/supabase-js";
import type { Context } from "../../types/context";
import { Database } from "./generated-types";

export class Location {
  constructor(
    private readonly _supabase: SupabaseClient<Database>,
    private readonly _context: Context
  ) {}

  async getOrCreateIssueLocation(issue: { issueId: number; issueUrl: string }): Promise<number> {
    let locationId: number | null = null;

    const { data: locationData } = await this._supabase
      .from("locations")
      .select("id")
      .eq("issue_id", issue.issueId)
      .eq("node_url", issue.issueUrl)
      .maybeSingle();

    if (!locationData) {
      const { owner, name } = this._context.payload.repository;
      const ownerName = typeof owner === "string" ? owner : owner.login;

      const { data: repoData } = await this._context.octokit.rest.repos.get({
        owner: ownerName,
        repo: name,
      });

      const { data: newLocationData, error } = await this._supabase
        .from("locations")
        .insert({
          node_url: issue.issueUrl,
          issue_id: issue.issueId,
          node_type: "Issue",
          repository_id: repoData.id,
        })
        .select("id")
        .single();

      if (!newLocationData || error) {
        throw this._context.logger.error("Failed to create a new location", { err: error instanceof Error ? error.message : String(error), issue });
      }

      locationId = newLocationData.id;
    } else {
      locationId = locationData.id;
    }

    if (!locationId) {
      throw this._context.logger.error("Failed to retrieve the related location from issue", { issue });
    }

    return locationId;
  }
}
