import type { SupabaseClient } from "@supabase/supabase-js";
import type { Context } from "../../types/context";
import { Database } from "./generated-types";

export type BigNumberish = bigint | string | number;

export interface PermitData {
  tokenType: "ERC20" | "ERC721";
  tokenAddress: string;
  beneficiary: string;
  nonce: BigNumberish;
  deadline: BigNumberish;
  owner: string;
  signature: string;
  amount?: BigNumberish;
}

export class Permits {
  constructor(
    private readonly _supabase: SupabaseClient<Database>,
    private readonly _context: Context
  ) {}

  /**
   * Get permit for a user and issue location
   */
  async getPermitByUserAndLocation(userId: number, locationId: number): Promise<PermitData | null> {
    const { data, error } = await this._supabase
      .from("permits")
      .select("*, tokens(address, network)")
      .eq("beneficiary_id", userId)
      .eq("location_id", locationId)
      .not("token_id", "is", null) // Only token permits, not XP
      .maybeSingle();

    if (error) {
      this._context.logger.error("Failed to get permit", { userId, locationId, err: error });
      throw error;
    }

    return data as PermitData | null;
  }
}
