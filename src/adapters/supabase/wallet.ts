import type { SupabaseClient } from "@supabase/supabase-js";
import type { Context } from "../../types/context";
import { Database } from "./generated-types";

export class Wallet {
  constructor(
    private readonly _supabase: SupabaseClient<Database>,
    private readonly _context: Context
  ) {}

  async getWalletByUserId(userId: number): Promise<string | null> {
    const { data, error } = await this._supabase.from("users").select("wallets(*)").eq("id", userId).maybeSingle();
    if (error) {
      this._context.logger.error("Failed to get wallet", { userId, err: error });
      throw error;
    }

    this._context.logger.info("Successfully fetched wallet", { userId, address: data });
    return data?.wallets?.[0]?.address ?? null;
  }
}
