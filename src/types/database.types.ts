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
    PostgrestVersion: "14.17"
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
      developer_profiles: {
        Row: {
          category: Database["public"]["Enums"]["job_category"]
          created_at: string
          id: string
          level: Database["public"]["Enums"]["experience_level"]
          location_pref: Database["public"]["Enums"]["location_pref"]
          stack: string[]
        }
        Insert: {
          category: Database["public"]["Enums"]["job_category"]
          created_at?: string
          id: string
          level: Database["public"]["Enums"]["experience_level"]
          location_pref: Database["public"]["Enums"]["location_pref"]
          stack?: string[]
        }
        Update: {
          category?: Database["public"]["Enums"]["job_category"]
          created_at?: string
          id?: string
          level?: Database["public"]["Enums"]["experience_level"]
          location_pref?: Database["public"]["Enums"]["location_pref"]
          stack?: string[]
        }
        Relationships: []
      }
      jobs: {
        Row: {
          category: Database["public"]["Enums"]["job_category"]
          company: string | null
          company_logo: string | null
          contract_type: Database["public"]["Enums"]["contract_type"] | null
          description: string | null
          fetched_at: string
          fingerprint: string
          id: string
          level: Database["public"]["Enums"]["experience_level"] | null
          location: string | null
          original_url: string
          published_at: string | null
          remote: boolean
          source_id: string
          stack_tags: string[]
          title: string
        }
        Insert: {
          category: Database["public"]["Enums"]["job_category"]
          company?: string | null
          company_logo?: string | null
          contract_type?: Database["public"]["Enums"]["contract_type"] | null
          description?: string | null
          fetched_at?: string
          fingerprint: string
          id?: string
          level?: Database["public"]["Enums"]["experience_level"] | null
          location?: string | null
          original_url: string
          published_at?: string | null
          remote?: boolean
          source_id: string
          stack_tags?: string[]
          title: string
        }
        Update: {
          category?: Database["public"]["Enums"]["job_category"]
          company?: string | null
          company_logo?: string | null
          contract_type?: Database["public"]["Enums"]["contract_type"] | null
          description?: string | null
          fetched_at?: string
          fingerprint?: string
          id?: string
          level?: Database["public"]["Enums"]["experience_level"] | null
          location?: string | null
          original_url?: string
          published_at?: string | null
          remote?: boolean
          source_id?: string
          stack_tags?: string[]
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "jobs_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "sources"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          created_at: string
          endpoint: string
          id: string
          keys_auth: string
          keys_p256dh: string
          user_id: string
        }
        Insert: {
          created_at?: string
          endpoint: string
          id?: string
          keys_auth: string
          keys_p256dh: string
          user_id: string
        }
        Update: {
          created_at?: string
          endpoint?: string
          id?: string
          keys_auth?: string
          keys_p256dh?: string
          user_id?: string
        }
        Relationships: []
      }
      sources: {
        Row: {
          active: boolean
          id: string
          last_fetched_at: string | null
          name: string
          type: Database["public"]["Enums"]["source_type"]
          url: string
        }
        Insert: {
          active?: boolean
          id?: string
          last_fetched_at?: string | null
          name: string
          type: Database["public"]["Enums"]["source_type"]
          url: string
        }
        Update: {
          active?: boolean
          id?: string
          last_fetched_at?: string | null
          name?: string
          type?: Database["public"]["Enums"]["source_type"]
          url?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      contract_type: "cdi" | "cdd" | "freelance" | "stage"
      experience_level: "junior" | "mid" | "senior"
      job_category:
        | "frontend"
        | "backend"
        | "fullstack"
        | "mobile"
        | "wordpress"
        | "devops"
      location_pref: "benin" | "africa" | "remote" | "international"
      source_type: "rss" | "api"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      contract_type: ["cdi", "cdd", "freelance", "stage"],
      experience_level: ["junior", "mid", "senior"],
      job_category: [
        "frontend",
        "backend",
        "fullstack",
        "mobile",
        "wordpress",
        "devops",
      ],
      location_pref: ["benin", "africa", "remote", "international"],
      source_type: ["rss", "api"],
    },
  },
} as const
