import { Context as PluginContext } from "@ubiquity-os/plugin-sdk";
import { Env } from "./env";
import { PluginSettings } from "./plugin-input";
import { SupabaseAdapter } from "../adapters/supabase";
import { customOctokit } from "@ubiquity-os/plugin-sdk/octokit";
export type Context<T extends SupportedEvents = SupportedEvents> = PluginContext<PluginSettings, Env, null, T> & {
  adapters?: {
    supabase: SupabaseAdapter;
  };
  octokit: InstanceType<typeof customOctokit>;
};
export type SupportedEvents = "issue_comment.created";
