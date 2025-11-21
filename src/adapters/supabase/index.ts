import type { SupabaseClient } from "@supabase/supabase-js";
import type { Context } from "../../types/context";
import { Database } from "./generated-types";
import { Permits } from "./permits";
import { Wallet } from "./wallet";
import { Location } from "./location";
import { User } from "./user";

export class SupabaseAdapter {
  private readonly _wallet: Wallet;
  private readonly _permits: Permits;
  private readonly _location: Location;
  private readonly _user: User;

  constructor(
    private readonly _context: Context,
    private readonly _client: SupabaseClient<Database>
  ) {
    this._wallet = new Wallet(this._client, this._context);
    this._permits = new Permits(this._client, this._context);
    this._location = new Location(this._client, this._context);
    this._user = new User(this._client, this._context);
  }

  // Expose supabase client for complex queries
  get supabase(): SupabaseClient<Database> {
    return this._client;
  }

  get wallet(): Wallet {
    return this._wallet;
  }

  get permits(): Permits {
    return this._permits;
  }

  get location(): Location {
    return this._location;
  }

  get user(): User {
    return this._user;
  }
}
