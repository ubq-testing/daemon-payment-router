/**
 * Supabase Database types
 * This should be generated from Supabase schema, but for now we define the minimal types needed
 */

export interface Database {
  public: {
    Tables: {
      permits: {
        Row: {
          id: number;
          amount: string;
          nonce: string;
          deadline: string;
          signature: string;
          beneficiary_id: number;
          location_id: number;
          token_id: number | null;
          partner_id: number | null;
        };
        Insert: {
          id?: number;
          amount: string;
          nonce: string;
          deadline: string;
          signature: string;
          beneficiary_id: number;
          location_id: number;
          token_id?: number | null;
          partner_id?: number | null;
        };
        Update: {
          id?: number;
          amount?: string;
          nonce?: string;
          deadline?: string;
          signature?: string;
          beneficiary_id?: number;
          location_id?: number;
          token_id?: number | null;
          partner_id?: number | null;
        };
      };
      users: {
        Row: {
          id: number;
        };
        Insert: {
          id: number;
        };
        Update: {
          id?: number;
        };
      };
      wallets: {
        Row: {
          id: number;
          address: string;
          user_id: number;
        };
        Insert: {
          id?: number;
          address: string;
          user_id: number;
        };
        Update: {
          id?: number;
          address?: string;
          user_id?: number;
        };
      };
      locations: {
        Row: {
          id: number;
          issue_id: number;
          node_url: string;
          node_type: string;
          repository_id: number;
        };
        Insert: {
          id?: number;
          issue_id: number;
          node_url: string;
          node_type: string;
          repository_id: number;
        };
        Update: {
          id?: number;
          issue_id?: number;
          node_url?: string;
          node_type?: string;
          repository_id?: number;
        };
      };
      tokens: {
        Row: {
          id: number;
          address: string;
          network: number;
        };
        Insert: {
          id?: number;
          address: string;
          network: number;
        };
        Update: {
          id?: number;
          address?: string;
          network?: number;
        };
      };
      partners: {
        Row: {
          id: number;
          wallet_id: number;
        };
        Insert: {
          id?: number;
          wallet_id: number;
        };
        Update: {
          id?: number;
          wallet_id?: number;
        };
      };
    };
  };
}
