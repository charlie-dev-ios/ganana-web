export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      entries: {
        Row: {
          created_at: string;
          deleted: boolean;
          entry_id: string;
          id: string;
          local_date: string;
          occurred_at: string;
          source: string;
          timezone: string;
          tracker_id: string;
          user_id: string;
          version: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          deleted?: boolean;
          entry_id?: string;
          id?: string;
          local_date: string;
          occurred_at: string;
          source?: string;
          timezone: string;
          tracker_id: string;
          user_id?: string;
          version: number;
        };
        Update: {
          created_at?: string;
          deleted?: boolean;
          entry_id?: string;
          id?: string;
          local_date?: string;
          occurred_at?: string;
          source?: string;
          timezone?: string;
          tracker_id?: string;
          user_id?: string;
          version?: number;
        };
        Relationships: [
          {
            foreignKeyName: "entries_tracker_id_user_id_fkey";
            columns: ["tracker_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "trackers";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      entry_values: {
        Row: {
          boolean_value: boolean | null;
          entry_version_id: string;
          field_id: string;
          tracker_id: string;
          unit: string | null;
          user_id: string;
          value: number | null;
        };
        ComputedFields: never;
        Insert: {
          boolean_value?: boolean | null;
          entry_version_id: string;
          field_id: string;
          tracker_id: string;
          unit?: string | null;
          user_id?: string;
          value?: number | null;
        };
        Update: {
          boolean_value?: boolean | null;
          entry_version_id?: string;
          field_id?: string;
          tracker_id?: string;
          unit?: string | null;
          user_id?: string;
          value?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "entry_values_entry_version_id_tracker_id_fkey";
            columns: ["entry_version_id", "tracker_id"];
            isOneToOne: false;
            referencedRelation: "current_entries";
            referencedColumns: ["id", "tracker_id"];
          },
          {
            foreignKeyName: "entry_values_entry_version_id_tracker_id_fkey";
            columns: ["entry_version_id", "tracker_id"];
            isOneToOne: false;
            referencedRelation: "entries";
            referencedColumns: ["id", "tracker_id"];
          },
          {
            foreignKeyName: "entry_values_field_id_tracker_id_fkey";
            columns: ["field_id", "tracker_id"];
            isOneToOne: false;
            referencedRelation: "tracker_fields";
            referencedColumns: ["id", "tracker_id"];
          },
          {
            foreignKeyName: "entry_values_tracker_id_user_id_fkey";
            columns: ["tracker_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "trackers";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      tracker_fields: {
        Row: {
          archived_at: string | null;
          created_at: string;
          id: string;
          name: string;
          position: number;
          tracker_id: string;
          type: Database["public"]["Enums"]["field_type"];
          unit: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          created_at?: string;
          id?: string;
          name: string;
          position?: number;
          tracker_id: string;
          type: Database["public"]["Enums"]["field_type"];
          unit?: string | null;
          user_id?: string;
        };
        Update: {
          archived_at?: string | null;
          created_at?: string;
          id?: string;
          name?: string;
          position?: number;
          tracker_id?: string;
          type?: Database["public"]["Enums"]["field_type"];
          unit?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tracker_fields_tracker_id_user_id_fkey";
            columns: ["tracker_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "trackers";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      trackers: {
        Row: {
          archived_at: string | null;
          cadence: Database["public"]["Enums"]["tracker_cadence"];
          created_at: string;
          id: string;
          name: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          cadence: Database["public"]["Enums"]["tracker_cadence"];
          created_at?: string;
          id?: string;
          name: string;
          user_id?: string;
        };
        Update: {
          archived_at?: string | null;
          cadence?: Database["public"]["Enums"]["tracker_cadence"];
          created_at?: string;
          id?: string;
          name?: string;
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      current_entries: {
        Row: {
          created_at: string;
          deleted: boolean;
          entry_id: string;
          id: string;
          local_date: string;
          occurred_at: string;
          source: string;
          timezone: string;
          tracker_id: string;
          user_id: string;
          version: number;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "entries_tracker_id_user_id_fkey";
            columns: ["tracker_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "trackers";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
    };
    Functions: {
      delete_entry: {
        Args: { p_base_version: number; p_entry_id: string };
        Returns: number;
      };
      delete_field: { Args: { p_field_id: string }; Returns: undefined };
      record_entry: {
        Args: {
          p_occurred_at: string;
          p_timezone: string;
          p_tracker_id: string;
          p_values: Json;
        };
        Returns: string;
      };
      revise_entry: {
        Args: {
          p_base_version: number;
          p_entry_id: string;
          p_occurred_at: string;
          p_timezone: string;
          p_values: Json;
        };
        Returns: number;
      };
    };
    Enums: {
      field_type: "number" | "boolean";
      tracker_cadence: "daily" | "weekly" | "monthly" | "irregular";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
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
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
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
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      field_type: ["number", "boolean"],
      tracker_cadence: ["daily", "weekly", "monthly", "irregular"],
    },
  },
} as const;
