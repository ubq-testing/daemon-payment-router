import { type SupabaseClient } from "@supabase/supabase-js";
import type { Context } from "../types/context";
import { Database } from "./supabase/generated-types";
import { SupabaseAdapter } from "./supabase/index";

export function createAdapters(supabaseClient: SupabaseClient<Database>, context: Context) {
  return {
    supabase: new SupabaseAdapter(context, supabaseClient),
  };
}
