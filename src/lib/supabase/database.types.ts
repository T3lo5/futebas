export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: { extensions?: Json; operationName?: string; query?: string; variables?: Json };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      app_settings: {
        Row: {
          default_monthly_fee: number;
          id: number;
          updated_at: string;
        };
        Insert: {
          default_monthly_fee?: number;
          id?: number;
          updated_at?: string;
        };
        Update: {
          default_monthly_fee?: number;
          id?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      attendance: {
        Row: {
          created_at: string;
          id: string;
          player_id: string;
          round_id: string;
          status: Database["public"]["Enums"]["attendance_status"];
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          player_id: string;
          round_id: string;
          status?: Database["public"]["Enums"]["attendance_status"];
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          player_id?: string;
          round_id?: string;
          status?: Database["public"]["Enums"]["attendance_status"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "attendance_player_id_fkey";
            columns: ["player_id"];
            isOneToOne: false;
            referencedRelation: "players";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "attendance_round_id_fkey";
            columns: ["round_id"];
            isOneToOne: false;
            referencedRelation: "rounds";
            referencedColumns: ["id"];
          },
        ];
      };
      fee_ledger_entries: {
        Row: {
          amount: number;
          created_at: string;
          id: string;
          kind: Database["public"]["Enums"]["fee_ledger_kind"];
          method: Database["public"]["Enums"]["payment_method"] | null;
          monthly_fee_id: string;
          notes: string | null;
          paid_at: string | null;
          player_id: string;
        };
        Insert: {
          amount: number;
          created_at?: string;
          id?: string;
          kind: Database["public"]["Enums"]["fee_ledger_kind"];
          method?: Database["public"]["Enums"]["payment_method"] | null;
          monthly_fee_id: string;
          notes?: string | null;
          paid_at?: string | null;
          player_id: string;
        };
        Update: {
          amount?: number;
          created_at?: string;
          id?: string;
          kind?: Database["public"]["Enums"]["fee_ledger_kind"];
          method?: Database["public"]["Enums"]["payment_method"] | null;
          monthly_fee_id?: string;
          notes?: string | null;
          paid_at?: string | null;
          player_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "fee_ledger_entries_monthly_fee_id_fkey";
            columns: ["monthly_fee_id"];
            isOneToOne: false;
            referencedRelation: "monthly_fees";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "fee_ledger_entries_player_id_fkey";
            columns: ["player_id"];
            isOneToOne: false;
            referencedRelation: "players";
            referencedColumns: ["id"];
          },
        ];
      };
      goals: {
        Row: {
          created_at: string;
          goal_type: Database["public"]["Enums"]["goal_type"];
          id: string;
          match_id: string;
          minute: number | null;
          player_id: string;
          round_id: string;
          team_id: string;
        };
        Insert: {
          created_at?: string;
          goal_type?: Database["public"]["Enums"]["goal_type"];
          id?: string;
          match_id: string;
          minute?: number | null;
          player_id: string;
          round_id: string;
          team_id: string;
        };
        Update: {
          created_at?: string;
          goal_type?: Database["public"]["Enums"]["goal_type"];
          id?: string;
          match_id?: string;
          minute?: number | null;
          player_id?: string;
          round_id?: string;
          team_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "goals_match_id_fkey";
            columns: ["match_id"];
            isOneToOne: false;
            referencedRelation: "matches";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "goals_player_id_fkey";
            columns: ["player_id"];
            isOneToOne: false;
            referencedRelation: "players";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "goals_round_id_fkey";
            columns: ["round_id"];
            isOneToOne: false;
            referencedRelation: "rounds";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "goals_team_id_fkey";
            columns: ["team_id"];
            isOneToOne: false;
            referencedRelation: "teams";
            referencedColumns: ["id"];
          },
        ];
      };
      match_teams: {
        Row: {
          created_at: string;
          id: string;
          match_id: string;
          round_id: string;
          team_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          match_id: string;
          round_id: string;
          team_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          match_id?: string;
          round_id?: string;
          team_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "match_teams_match_id_fkey";
            columns: ["match_id"];
            isOneToOne: false;
            referencedRelation: "matches";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "match_teams_round_id_fkey";
            columns: ["round_id"];
            isOneToOne: false;
            referencedRelation: "rounds";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "match_teams_team_id_fkey";
            columns: ["team_id"];
            isOneToOne: false;
            referencedRelation: "teams";
            referencedColumns: ["id"];
          },
        ];
      };
      matches: {
        Row: {
          created_at: string;
          ended_at: string | null;
          id: string;
          notes: string | null;
          round_id: string;
          started_at: string | null;
          status: Database["public"]["Enums"]["match_status"];
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          ended_at?: string | null;
          id?: string;
          notes?: string | null;
          round_id: string;
          started_at?: string | null;
          status?: Database["public"]["Enums"]["match_status"];
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          ended_at?: string | null;
          id?: string;
          notes?: string | null;
          round_id?: string;
          started_at?: string | null;
          status?: Database["public"]["Enums"]["match_status"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "matches_round_id_fkey";
            columns: ["round_id"];
            isOneToOne: false;
            referencedRelation: "rounds";
            referencedColumns: ["id"];
          },
        ];
      };
      monthly_fees: {
        Row: {
          amount: number;
          competence: string;
          created_at: string;
          id: string;
          notes: string | null;
          player_id: string;
          updated_at: string;
        };
        Insert: {
          amount: number;
          competence: string;
          created_at?: string;
          id?: string;
          notes?: string | null;
          player_id: string;
          updated_at?: string;
        };
        Update: {
          amount?: number;
          competence?: string;
          created_at?: string;
          id?: string;
          notes?: string | null;
          player_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "monthly_fees_player_id_fkey";
            columns: ["player_id"];
            isOneToOne: false;
            referencedRelation: "players";
            referencedColumns: ["id"];
          },
        ];
      };
      player_secondary_positions: {
        Row: {
          created_at: string;
          id: string;
          player_id: string;
          position: Database["public"]["Enums"]["player_position"];
        };
        Insert: {
          created_at?: string;
          id?: string;
          player_id: string;
          position: Database["public"]["Enums"]["player_position"];
        };
        Update: {
          created_at?: string;
          id?: string;
          player_id?: string;
          position?: Database["public"]["Enums"]["player_position"];
        };
        Relationships: [
          {
            foreignKeyName: "player_secondary_positions_player_id_fkey";
            columns: ["player_id"];
            isOneToOne: false;
            referencedRelation: "players";
            referencedColumns: ["id"];
          },
        ];
      };
      players: {
        Row: {
          created_at: string;
          id: string;
          is_active: boolean;
          is_goalkeeper: boolean;
          name: string;
          nickname: string | null;
          notes: string | null;
          primary_position: Database["public"]["Enums"]["player_position"];
          skill_rating: number;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          is_active?: boolean;
          is_goalkeeper?: boolean;
          name: string;
          nickname?: string | null;
          notes?: string | null;
          primary_position: Database["public"]["Enums"]["player_position"];
          skill_rating: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          is_active?: boolean;
          is_goalkeeper?: boolean;
          name?: string;
          nickname?: string | null;
          notes?: string | null;
          primary_position?: Database["public"]["Enums"]["player_position"];
          skill_rating?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          created_at: string;
          display_name: string;
          id: string;
          is_active: boolean;
          role: Database["public"]["Enums"]["app_role"];
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          display_name: string;
          id: string;
          is_active?: boolean;
          role?: Database["public"]["Enums"]["app_role"];
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          display_name?: string;
          id?: string;
          is_active?: boolean;
          role?: Database["public"]["Enums"]["app_role"];
          updated_at?: string;
        };
        Relationships: [];
      };
      round_draw_assignments: {
        Row: {
          created_at: string;
          draw_id: string;
          id: string;
          is_reserve: boolean;
          player_id: string;
          team_index: number;
        };
        Insert: {
          created_at?: string;
          draw_id: string;
          id?: string;
          is_reserve?: boolean;
          player_id: string;
          team_index: number;
        };
        Update: {
          created_at?: string;
          draw_id?: string;
          id?: string;
          is_reserve?: boolean;
          player_id?: string;
          team_index?: number;
        };
        Relationships: [
          {
            foreignKeyName: "round_draw_assignments_draw_id_fkey";
            columns: ["draw_id"];
            isOneToOne: false;
            referencedRelation: "round_draws";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "round_draw_assignments_player_id_fkey";
            columns: ["player_id"];
            isOneToOne: false;
            referencedRelation: "players";
            referencedColumns: ["id"];
          },
        ];
      };
      round_draws: {
        Row: {
          algorithm_version: string;
          confirmed_at: string | null;
          created_at: string;
          id: string;
          is_official: boolean;
          metrics: NonNullable<Json>;
          params: NonNullable<Json>;
          round_id: string;
          seed: string;
          version: number;
          warnings: NonNullable<Json>;
        };
        Insert: {
          algorithm_version: string;
          confirmed_at?: string | null;
          created_at?: string;
          id?: string;
          is_official?: boolean;
          metrics?: NonNullable<Json>;
          params?: NonNullable<Json>;
          round_id: string;
          seed: string;
          version: number;
          warnings?: NonNullable<Json>;
        };
        Update: {
          algorithm_version?: string;
          confirmed_at?: string | null;
          created_at?: string;
          id?: string;
          is_official?: boolean;
          metrics?: NonNullable<Json>;
          params?: NonNullable<Json>;
          round_id?: string;
          seed?: string;
          version?: number;
          warnings?: NonNullable<Json>;
        };
        Relationships: [
          {
            foreignKeyName: "round_draws_round_id_fkey";
            columns: ["round_id"];
            isOneToOne: false;
            referencedRelation: "rounds";
            referencedColumns: ["id"];
          },
        ];
      };
      rounds: {
        Row: {
          created_at: string;
          id: string;
          notes: string | null;
          players_per_team: number;
          round_date: string;
          status: Database["public"]["Enums"]["round_status"];
          team_configs: Json;
          goalkeeper_mode: Database["public"]["Enums"]["goalkeeper_mode"];
          team_count: number;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          notes?: string | null;
          players_per_team?: number;
          round_date: string;
          status?: Database["public"]["Enums"]["round_status"];
          team_configs?: Json;
          goalkeeper_mode?: Database["public"]["Enums"]["goalkeeper_mode"];
          team_count?: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          notes?: string | null;
          players_per_team?: number;
          round_date?: string;
          status?: Database["public"]["Enums"]["round_status"];
          team_configs?: Json;
          goalkeeper_mode?: Database["public"]["Enums"]["goalkeeper_mode"];
          team_count?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      team_players: {
        Row: {
          created_at: string;
          id: string;
          player_id: string;
          round_id: string;
          team_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          player_id: string;
          round_id: string;
          team_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          player_id?: string;
          round_id?: string;
          team_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "team_players_player_id_fkey";
            columns: ["player_id"];
            isOneToOne: false;
            referencedRelation: "players";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "team_players_round_id_fkey";
            columns: ["round_id"];
            isOneToOne: false;
            referencedRelation: "rounds";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "team_players_team_id_fkey";
            columns: ["team_id"];
            isOneToOne: false;
            referencedRelation: "teams";
            referencedColumns: ["id"];
          },
        ];
      };
      teams: {
        Row: {
          created_at: string;
          draw_id: string;
          id: string;
          name: string;
          round_id: string;
          team_index: number;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          draw_id: string;
          id?: string;
          name: string;
          round_id: string;
          team_index: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          draw_id?: string;
          id?: string;
          name?: string;
          round_id?: string;
          team_index?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "teams_draw_id_fkey";
            columns: ["draw_id"];
            isOneToOne: false;
            referencedRelation: "round_draws";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "teams_round_id_fkey";
            columns: ["round_id"];
            isOneToOne: false;
            referencedRelation: "rounds";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      public_next_round: {
        Row: {
          id: string;
          round_date: string;
          status: Database["public"]["Enums"]["round_status"];
        };
        Relationships: [];
      };
      public_players: {
        Row: {
          id: string;
          display_name: string;
          primary_position: Database["public"]["Enums"]["player_position"];
          is_goalkeeper: boolean;
        };
        Relationships: [];
      };
      public_scorers: {
        Row: {
          player_id: string;
          display_name: string;
          goals: number;
        };
        Relationships: [];
      };
      public_round_attendance: {
        Row: {
          round_id: string;
          confirmed_count: number;
        };
        Relationships: [];
      };
      public_round_assignments: {
        Row: {
          round_id: string;
          player_id: string;
          team_index: number;
          is_reserve: boolean;
        };
        Relationships: [];
      };
      public_teams: {
        Row: {
          id: string;
          round_id: string;
          name: string;
          color: string | null;
          team_order: number;
        };
        Relationships: [];
      };
    };
    Functions: {
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
    };
    Enums: {
      app_role: "admin";
      attendance_status: "pending" | "confirmed" | "absent";
      fee_ledger_kind: "payment" | "waiver" | "refund" | "adjustment_credit" | "adjustment_debit";
      goal_type: "regular" | "own_goal" | "penalty";
      match_status: "scheduled" | "in_progress" | "finished" | "cancelled";
      payment_method: "pix" | "cash" | "transfer" | "card" | "other";
      player_position: "goleiro" | "zagueiro" | "lateral" | "meia" | "atacante";
      round_status: "draft" | "attendance_closed" | "draw_confirmed" | "completed";
      goalkeeper_mode: "line" | "rotation";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      app_role: ["admin"],
      attendance_status: ["pending", "confirmed", "absent"],
      fee_ledger_kind: ["payment", "waiver", "refund", "adjustment_credit", "adjustment_debit"],
      goal_type: ["regular", "own_goal", "penalty"],
      match_status: ["scheduled", "in_progress", "finished", "cancelled"],
      payment_method: ["pix", "cash", "transfer", "card", "other"],
      player_position: ["goleiro", "zagueiro", "lateral", "meia", "atacante"],
      round_status: ["draft", "attendance_closed", "draw_confirmed", "completed"],
    },
  },
} as const;
