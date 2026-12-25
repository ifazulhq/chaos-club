export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      accounts: {
        Row: {
          created_at: string
          guest_id: string
          recovery_lookup: string
          rotated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          guest_id: string
          recovery_lookup: string
          rotated_at?: string
        }
        Update: {
          created_at?: string
          guest_id?: string
          recovery_lookup?: string
          rotated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "accounts_guest_id_fkey"
            columns: ["guest_id"]
            isOneToOne: true
            referencedRelation: "guest_lifetime_stats"
            referencedColumns: ["guest_id"]
          },
          {
            foreignKeyName: "accounts_guest_id_fkey"
            columns: ["guest_id"]
            isOneToOne: true
            referencedRelation: "guests"
            referencedColumns: ["id"]
          },
        ]
      }
      analytics_events: {
        Row: {
          created_at: string
          game_slug: string | null
          id: number
          locale: string | null
          metadata: NonNullable<Json>
          name: string
          path: string | null
          room_code: string | null
          visitor_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          game_slug?: string | null
          id?: never
          locale?: string | null
          metadata?: NonNullable<Json>
          name: string
          path?: string | null
          room_code?: string | null
          visitor_id?: string | null
        }
        Update: {
          created_at?: string
          game_slug?: string | null
          id?: never
          locale?: string | null
          metadata?: NonNullable<Json>
          name?: string
          path?: string | null
          room_code?: string | null
          visitor_id?: string | null
        }
        Relationships: []
      }
      crew_members: {
        Row: {
          crew_id: string
          guest_id: string
          joined_at: string
          role: string
        }
        ComputedFields: never
        Insert: {
          crew_id: string
          guest_id: string
          joined_at?: string
          role?: string
        }
        Update: {
          crew_id?: string
          guest_id?: string
          joined_at?: string
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "crew_members_crew_id_fkey"
            columns: ["crew_id"]
            isOneToOne: false
            referencedRelation: "crews"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crew_members_guest_id_fkey"
            columns: ["guest_id"]
            isOneToOne: false
            referencedRelation: "guest_lifetime_stats"
            referencedColumns: ["guest_id"]
          },
          {
            foreignKeyName: "crew_members_guest_id_fkey"
            columns: ["guest_id"]
            isOneToOne: false
            referencedRelation: "guests"
            referencedColumns: ["id"]
          },
        ]
      }
      crews: {
        Row: {
          code: string
          created_at: string
          emblem: string
          id: string
          name: string
          owner_guest_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          emblem: string
          id?: string
          name: string
          owner_guest_id: string
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          emblem?: string
          id?: string
          name?: string
          owner_guest_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "crews_owner_guest_id_fkey"
            columns: ["owner_guest_id"]
            isOneToOne: false
            referencedRelation: "guest_lifetime_stats"
            referencedColumns: ["guest_id"]
          },
          {
            foreignKeyName: "crews_owner_guest_id_fkey"
            columns: ["owner_guest_id"]
            isOneToOne: false
            referencedRelation: "guests"
            referencedColumns: ["id"]
          },
        ]
      }
      draw_guesses: {
        Row: {
          created_at: string
          guess_text: string
          guesser_guest_id: string
          id: string
          is_correct: boolean
          normalized_guess: string
          response_ms: number
          round_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          guess_text: string
          guesser_guest_id: string
          id?: string
          is_correct?: boolean
          normalized_guess: string
          response_ms?: number
          round_id: string
        }
        Update: {
          created_at?: string
          guess_text?: string
          guesser_guest_id?: string
          id?: string
          is_correct?: boolean
          normalized_guess?: string
          response_ms?: number
          round_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "draw_guesses_guesser_guest_id_fkey"
            columns: ["guesser_guest_id"]
            isOneToOne: false
            referencedRelation: "guest_lifetime_stats"
            referencedColumns: ["guest_id"]
          },
          {
            foreignKeyName: "draw_guesses_guesser_guest_id_fkey"
            columns: ["guesser_guest_id"]
            isOneToOne: false
            referencedRelation: "guests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "draw_guesses_round_id_fkey"
            columns: ["round_id"]
            isOneToOne: false
            referencedRelation: "rounds"
            referencedColumns: ["id"]
          },
        ]
      }
      game_prompts: {
        Row: {
          active: boolean
          created_at: string
          game_slug: string
          id: number
          public_payload: NonNullable<Json>
          secret_payload: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          game_slug: string
          id?: never
          public_payload: NonNullable<Json>
          secret_payload?: NonNullable<Json>
        }
        Update: {
          active?: boolean
          created_at?: string
          game_slug?: string
          id?: never
          public_payload?: NonNullable<Json>
          secret_payload?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "game_prompts_game_slug_fkey"
            columns: ["game_slug"]
            isOneToOne: false
            referencedRelation: "game_rules"
            referencedColumns: ["game_slug"]
          },
        ]
      }
      game_rules: {
        Row: {
          countdown_seconds: number
          engine: string
          game_slug: string
          max_players: number
          min_players: number
          prep_seconds: number
          reveal_seconds: number
          scoring_seconds: number
          submission_seconds: number
          total_rounds: number
        }
        ComputedFields: never
        Insert: {
          countdown_seconds?: number
          engine: string
          game_slug: string
          max_players: number
          min_players: number
          prep_seconds?: number
          reveal_seconds: number
          scoring_seconds?: number
          submission_seconds: number
          total_rounds: number
        }
        Update: {
          countdown_seconds?: number
          engine?: string
          game_slug?: string
          max_players?: number
          min_players?: number
          prep_seconds?: number
          reveal_seconds?: number
          scoring_seconds?: number
          submission_seconds?: number
          total_rounds?: number
        }
        Relationships: []
      }
      gtf_guesses: {
        Row: {
          created_at: string
          guessed_author_guest_id: string
          guesser_guest_id: string
          id: string
          is_correct: boolean | null
          option_id: string
          round_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          guessed_author_guest_id: string
          guesser_guest_id: string
          id?: string
          is_correct?: boolean | null
          option_id: string
          round_id: string
        }
        Update: {
          created_at?: string
          guessed_author_guest_id?: string
          guesser_guest_id?: string
          id?: string
          is_correct?: boolean | null
          option_id?: string
          round_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "gtf_guesses_guessed_author_guest_id_fkey"
            columns: ["guessed_author_guest_id"]
            isOneToOne: false
            referencedRelation: "guest_lifetime_stats"
            referencedColumns: ["guest_id"]
          },
          {
            foreignKeyName: "gtf_guesses_guessed_author_guest_id_fkey"
            columns: ["guessed_author_guest_id"]
            isOneToOne: false
            referencedRelation: "guests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gtf_guesses_guesser_guest_id_fkey"
            columns: ["guesser_guest_id"]
            isOneToOne: false
            referencedRelation: "guest_lifetime_stats"
            referencedColumns: ["guest_id"]
          },
          {
            foreignKeyName: "gtf_guesses_guesser_guest_id_fkey"
            columns: ["guesser_guest_id"]
            isOneToOne: false
            referencedRelation: "guests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gtf_guesses_option_id_fkey"
            columns: ["option_id"]
            isOneToOne: false
            referencedRelation: "round_options"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gtf_guesses_round_id_fkey"
            columns: ["round_id"]
            isOneToOne: false
            referencedRelation: "rounds"
            referencedColumns: ["id"]
          },
        ]
      }
      guests: {
        Row: {
          avatar: string
          created_at: string
          id: string
          last_seen_at: string
          nickname: string
        }
        ComputedFields: never
        Insert: {
          avatar: string
          created_at?: string
          id: string
          last_seen_at?: string
          nickname: string
        }
        Update: {
          avatar?: string
          created_at?: string
          id?: string
          last_seen_at?: string
          nickname?: string
        }
        Relationships: []
      }
      rate_limits: {
        Row: {
          count: number
          key: string
          window_start: string
        }
        ComputedFields: never
        Insert: {
          count: number
          key: string
          window_start: string
        }
        Update: {
          count?: number
          key?: string
          window_start?: string
        }
        Relationships: []
      }
      room_events: {
        Row: {
          created_at: string
          event_type: string
          id: number
          payload: NonNullable<Json>
          room_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_type: string
          id?: never
          payload?: NonNullable<Json>
          room_id: string
        }
        Update: {
          created_at?: string
          event_type?: string
          id?: never
          payload?: NonNullable<Json>
          room_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "room_events_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      room_players: {
        Row: {
          answers_count: number
          guest_id: string
          joined_at: string
          last_seen_at: string
          room_id: string
          round_wins: number
          score: number
          status: Database["public"]["Enums"]["player_status"]
          total_response_ms: number
        }
        ComputedFields: never
        Insert: {
          answers_count?: number
          guest_id: string
          joined_at?: string
          last_seen_at?: string
          room_id: string
          round_wins?: number
          score?: number
          status?: Database["public"]["Enums"]["player_status"]
          total_response_ms?: number
        }
        Update: {
          answers_count?: number
          guest_id?: string
          joined_at?: string
          last_seen_at?: string
          room_id?: string
          round_wins?: number
          score?: number
          status?: Database["public"]["Enums"]["player_status"]
          total_response_ms?: number
        }
        Relationships: [
          {
            foreignKeyName: "room_players_guest_id_fkey"
            columns: ["guest_id"]
            isOneToOne: false
            referencedRelation: "guest_lifetime_stats"
            referencedColumns: ["guest_id"]
          },
          {
            foreignKeyName: "room_players_guest_id_fkey"
            columns: ["guest_id"]
            isOneToOne: false
            referencedRelation: "guests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "room_players_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      rooms: {
        Row: {
          cancelled_at: string | null
          code: string
          created_at: string
          crew_id: string | null
          current_round: number
          deadline_at: string | null
          finished_at: string | null
          game_slug: string
          host_guest_id: string
          id: string
          idle_expires_at: string
          max_players: number
          min_players: number
          started_at: string | null
          state_version: number
          status: Database["public"]["Enums"]["room_status"]
          total_rounds: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cancelled_at?: string | null
          code: string
          created_at?: string
          crew_id?: string | null
          current_round?: number
          deadline_at?: string | null
          finished_at?: string | null
          game_slug: string
          host_guest_id: string
          id?: string
          idle_expires_at?: string
          max_players: number
          min_players: number
          started_at?: string | null
          state_version?: number
          status?: Database["public"]["Enums"]["room_status"]
          total_rounds: number
          updated_at?: string
        }
        Update: {
          cancelled_at?: string | null
          code?: string
          created_at?: string
          crew_id?: string | null
          current_round?: number
          deadline_at?: string | null
          finished_at?: string | null
          game_slug?: string
          host_guest_id?: string
          id?: string
          idle_expires_at?: string
          max_players?: number
          min_players?: number
          started_at?: string | null
          state_version?: number
          status?: Database["public"]["Enums"]["room_status"]
          total_rounds?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rooms_crew_id_fkey"
            columns: ["crew_id"]
            isOneToOne: false
            referencedRelation: "crews"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rooms_game_slug_fkey"
            columns: ["game_slug"]
            isOneToOne: false
            referencedRelation: "game_rules"
            referencedColumns: ["game_slug"]
          },
          {
            foreignKeyName: "rooms_host_guest_id_fkey"
            columns: ["host_guest_id"]
            isOneToOne: false
            referencedRelation: "guest_lifetime_stats"
            referencedColumns: ["guest_id"]
          },
          {
            foreignKeyName: "rooms_host_guest_id_fkey"
            columns: ["host_guest_id"]
            isOneToOne: false
            referencedRelation: "guests"
            referencedColumns: ["id"]
          },
        ]
      }
      round_options: {
        Row: {
          author_guest_id: string
          body: string
          created_at: string
          display_order: number
          id: string
          round_id: string
        }
        ComputedFields: never
        Insert: {
          author_guest_id: string
          body: string
          created_at?: string
          display_order: number
          id?: string
          round_id: string
        }
        Update: {
          author_guest_id?: string
          body?: string
          created_at?: string
          display_order?: number
          id?: string
          round_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "round_options_author_guest_id_fkey"
            columns: ["author_guest_id"]
            isOneToOne: false
            referencedRelation: "guest_lifetime_stats"
            referencedColumns: ["guest_id"]
          },
          {
            foreignKeyName: "round_options_author_guest_id_fkey"
            columns: ["author_guest_id"]
            isOneToOne: false
            referencedRelation: "guests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "round_options_round_id_fkey"
            columns: ["round_id"]
            isOneToOne: false
            referencedRelation: "rounds"
            referencedColumns: ["id"]
          },
        ]
      }
      round_scores: {
        Row: {
          breakdown: NonNullable<Json>
          created_at: string
          guest_id: string
          points: number
          round_id: string
          won: boolean
        }
        ComputedFields: never
        Insert: {
          breakdown?: NonNullable<Json>
          created_at?: string
          guest_id: string
          points?: number
          round_id: string
          won?: boolean
        }
        Update: {
          breakdown?: NonNullable<Json>
          created_at?: string
          guest_id?: string
          points?: number
          round_id?: string
          won?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "round_scores_guest_id_fkey"
            columns: ["guest_id"]
            isOneToOne: false
            referencedRelation: "guest_lifetime_stats"
            referencedColumns: ["guest_id"]
          },
          {
            foreignKeyName: "round_scores_guest_id_fkey"
            columns: ["guest_id"]
            isOneToOne: false
            referencedRelation: "guests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "round_scores_round_id_fkey"
            columns: ["round_id"]
            isOneToOne: false
            referencedRelation: "rounds"
            referencedColumns: ["id"]
          },
        ]
      }
      rounds: {
        Row: {
          created_at: string
          drawer_guest_id: string | null
          engine: string | null
          id: string
          opened_at: string
          prompt_id: number | null
          public_payload: NonNullable<Json>
          reveal_deadline_at: string | null
          room_id: string
          round_number: number
          scored_at: string | null
          secret_payload: NonNullable<Json>
          source_slug: string | null
          submission_deadline_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          drawer_guest_id?: string | null
          engine?: string | null
          id?: string
          opened_at?: string
          prompt_id?: number | null
          public_payload: NonNullable<Json>
          reveal_deadline_at?: string | null
          room_id: string
          round_number: number
          scored_at?: string | null
          secret_payload?: NonNullable<Json>
          source_slug?: string | null
          submission_deadline_at: string
        }
        Update: {
          created_at?: string
          drawer_guest_id?: string | null
          engine?: string | null
          id?: string
          opened_at?: string
          prompt_id?: number | null
          public_payload?: NonNullable<Json>
          reveal_deadline_at?: string | null
          room_id?: string
          round_number?: number
          scored_at?: string | null
          secret_payload?: NonNullable<Json>
          source_slug?: string | null
          submission_deadline_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rounds_drawer_guest_id_fkey"
            columns: ["drawer_guest_id"]
            isOneToOne: false
            referencedRelation: "guest_lifetime_stats"
            referencedColumns: ["guest_id"]
          },
          {
            foreignKeyName: "rounds_drawer_guest_id_fkey"
            columns: ["drawer_guest_id"]
            isOneToOne: false
            referencedRelation: "guests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rounds_prompt_id_fkey"
            columns: ["prompt_id"]
            isOneToOne: false
            referencedRelation: "game_prompts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rounds_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      submissions: {
        Row: {
          guest_id: string
          id: string
          is_correct: boolean | null
          payload: NonNullable<Json>
          response_ms: number
          round_id: string
          submitted_at: string
        }
        ComputedFields: never
        Insert: {
          guest_id: string
          id?: string
          is_correct?: boolean | null
          payload: NonNullable<Json>
          response_ms?: number
          round_id: string
          submitted_at?: string
        }
        Update: {
          guest_id?: string
          id?: string
          is_correct?: boolean | null
          payload?: NonNullable<Json>
          response_ms?: number
          round_id?: string
          submitted_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "submissions_guest_id_fkey"
            columns: ["guest_id"]
            isOneToOne: false
            referencedRelation: "guest_lifetime_stats"
            referencedColumns: ["guest_id"]
          },
          {
            foreignKeyName: "submissions_guest_id_fkey"
            columns: ["guest_id"]
            isOneToOne: false
            referencedRelation: "guests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "submissions_round_id_fkey"
            columns: ["round_id"]
            isOneToOne: false
            referencedRelation: "rounds"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      guest_lifetime_stats: {
        Row: {
          answers: number | null
          avatar: string | null
          avg_response_ms: number | null
          favourite_game: string | null
          guest_id: string | null
          last_played_at: string | null
          matches: number | null
          nickname: string | null
          points: number | null
          round_wins: number | null
          wins: number | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      cancel_room: { Args: { p_guest: string; p_room: string }; Returns: Json }
      consume_rate_limit: {
        Args: { p_key: string; p_limit: number; p_window_seconds: number }
        Returns: boolean
      }
      create_account: {
        Args: { p_guest: string; p_lookup: string }
        Returns: Json
      }
      create_crew: {
        Args: { p_emblem: string; p_name: string; p_owner: string }
        Returns: Json
      }
      create_room: {
        Args: { p_game: string; p_host: string; p_max_players: number }
        Returns: Json
      }
      create_round_options: {
        Args: { p_room: string; p_round: string }
        Returns: undefined
      }
      deal_round: {
        Args: { p_room: string; p_round_number: number }
        Returns: undefined
      }
      disband_crew: { Args: { p_crew: string; p_guest: string }; Returns: Json }
      find_account_by_key: { Args: { p_lookup: string }; Returns: Json }
      get_account: { Args: { p_guest: string }; Returns: Json }
      get_crew: { Args: { p_code: string; p_guest: string }; Returns: Json }
      get_guest_history: {
        Args: { p_guest: string; p_limit?: number }
        Returns: Json
      }
      get_leaderboard: {
        Args: { p_crew_code?: string; p_limit?: number; p_scope?: string }
        Returns: Json
      }
      get_match_recap: { Args: { p_code: string }; Returns: Json }
      get_room_gate: {
        Args: { p_code: string; p_guest: string }
        Returns: Json
      }
      get_room_snapshot: {
        Args: { p_guest: string; p_room: string }
        Returns: Json
      }
      get_room_snapshot_by_code: {
        Args: { p_code: string; p_guest: string }
        Returns: Json
      }
      heartbeat: {
        Args: { p_guest: string; p_room: string }
        Returns: undefined
      }
      join_crew: { Args: { p_code: string; p_guest: string }; Returns: Json }
      join_room: { Args: { p_code: string; p_guest: string }; Returns: Json }
      leave_crew: { Args: { p_crew: string; p_guest: string }; Returns: Json }
      leave_room: { Args: { p_guest: string; p_room: string }; Returns: Json }
      new_room_code: { Args: Record<PropertyKey, never>; Returns: string }
      normalize_guess: { Args: { p_text: string }; Returns: string }
      rotate_account_key: {
        Args: { p_guest: string; p_lookup: string }
        Returns: Json
      }
      score_round: {
        Args: { p_room: string; p_round: string }
        Returns: undefined
      }
      start_room: { Args: { p_guest: string; p_room: string }; Returns: Json }
      submit_answer: {
        Args: { p_guest: string; p_payload: Json; p_room: string }
        Returns: Json
      }
      submit_draw_guess: {
        Args: { p_guess: string; p_guest: string; p_room: string }
        Returns: Json
      }
      submit_guess: {
        Args: {
          p_author_id: string
          p_guest: string
          p_option_id: string
          p_room: string
        }
        Returns: Json
      }
      tag_room_crew: {
        Args: { p_crew: string; p_guest: string; p_room: string }
        Returns: Json
      }
      tick_room: { Args: { p_room: string }; Returns: Json }
      upsert_guest: {
        Args: { p_avatar: string; p_id: string; p_nickname: string }
        Returns: undefined
      }
    }
    Enums: {
      game_slug:
        | "would-you-rather"
        | "most-likely-to"
        | "guess-the-friend"
        | "rapid-fire-trivia"
      player_status: "ACTIVE" | "LEFT" | "KICKED"
      room_status:
        | "WAITING"
        | "STARTING"
        | "IN_PROGRESS"
        | "ROUND_SUBMISSION"
        | "ROUND_REVEAL"
        | "ROUND_SCORING"
        | "FINISHED"
        | "CANCELLED"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      game_slug: [
        "would-you-rather",
        "most-likely-to",
        "guess-the-friend",
        "rapid-fire-trivia",
      ],
      player_status: ["ACTIVE", "LEFT", "KICKED"],
      room_status: [
        "WAITING",
        "STARTING",
        "IN_PROGRESS",
        "ROUND_SUBMISSION",
        "ROUND_REVEAL",
        "ROUND_SCORING",
        "FINISHED",
        "CANCELLED",
      ],
    },
  },
} as const
