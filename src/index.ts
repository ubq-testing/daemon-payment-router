import { createClient } from "@supabase/supabase-js";
import { handleBridgeCommand } from "./handlers/bridge-command";
import { createAdapters } from "./adapters";
import { Context } from "./types";
import { isCommentEvent } from "./types/typeguards";
import { Database } from "./adapters/supabase/generated-types";

export async function runPlugin(context: Context) {
  const { logger, eventName } = context;
  if (!context.adapters) {
    const supabaseClient = createClient<Database>(context.env.SUPABASE_URL, context.env.SUPABASE_KEY);
    context.adapters = createAdapters(supabaseClient, context);
  }

  if (isCommentEvent(context)) {
    return await handleBridgeCommand(context);
  }

  logger.error(`Unsupported event: ${eventName}`);
}
