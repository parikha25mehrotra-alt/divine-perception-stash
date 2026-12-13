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
  public: {
    Tables: {
      app_settings: {
        Row: {
          created_at: string
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          key: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Update: {
          created_at?: string
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      channels: {
        Row: {
          active: boolean
          api_mode: string
          created_at: string
          display_cap: number
          id: string
          kind: string
          name: string
          notes: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          api_mode?: string
          created_at?: string
          display_cap?: number
          id: string
          kind?: string
          name: string
          notes?: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          api_mode?: string
          created_at?: string
          display_cap?: number
          id?: string
          kind?: string
          name?: string
          notes?: string
          updated_at?: string
        }
        Relationships: []
      }
      designs: {
        Row: {
          active: boolean
          band_elastic_id: number | null
          band_fabric_id: number | null
          bra_pattern_id: number | null
          brief_pattern_id: number | null
          closure_fabric_id: number | null
          created_at: string
          foldover_elastic_id: number | null
          id: number
          inner_fabric_id: number | null
          main_fabric_id: number | null
          name: string
          notes: string
          thread_material_id: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          band_elastic_id?: number | null
          band_fabric_id?: number | null
          bra_pattern_id?: number | null
          brief_pattern_id?: number | null
          closure_fabric_id?: number | null
          created_at?: string
          foldover_elastic_id?: number | null
          id?: number
          inner_fabric_id?: number | null
          main_fabric_id?: number | null
          name: string
          notes?: string
          thread_material_id?: number | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          band_elastic_id?: number | null
          band_fabric_id?: number | null
          bra_pattern_id?: number | null
          brief_pattern_id?: number | null
          closure_fabric_id?: number | null
          created_at?: string
          foldover_elastic_id?: number | null
          id?: number
          inner_fabric_id?: number | null
          main_fabric_id?: number | null
          name?: string
          notes?: string
          thread_material_id?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "designs_bra_pattern_id_fkey"
            columns: ["bra_pattern_id"]
            isOneToOne: false
            referencedRelation: "patterns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "designs_brief_pattern_id_fkey"
            columns: ["brief_pattern_id"]
            isOneToOne: false
            referencedRelation: "patterns"
            referencedColumns: ["id"]
          },
        ]
      }
      listings: {
        Row: {
          active: boolean
          channel_id: string
          created_at: string
          design_id: number | null
          design_name: string
          id: string
          listed_qty: number
          product_type: string
          size: string
          sku: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          channel_id: string
          created_at?: string
          design_id?: number | null
          design_name?: string
          id?: string
          listed_qty?: number
          product_type: string
          size: string
          sku?: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          channel_id?: string
          created_at?: string
          design_id?: number | null
          design_name?: string
          id?: string
          listed_qty?: number
          product_type?: string
          size?: string
          sku?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "listings_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "channels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "listings_design_id_fkey"
            columns: ["design_id"]
            isOneToOne: false
            referencedRelation: "designs"
            referencedColumns: ["id"]
          },
        ]
      }
      materials: {
        Row: {
          category: string
          color_hex: string | null
          cost_per_unit: number
          created_at: string
          id: number
          is_undyed: boolean
          low_stock_threshold: number
          name: string
          quantity: number
          supplier_name: string
          supplier_phone: string
          unit: string
          updated_at: string
          width_cm: number | null
        }
        ComputedFields: never
        Insert: {
          category: string
          color_hex?: string | null
          cost_per_unit?: number
          created_at?: string
          id?: number
          is_undyed?: boolean
          low_stock_threshold?: number
          name: string
          quantity?: number
          supplier_name?: string
          supplier_phone?: string
          unit?: string
          updated_at?: string
          width_cm?: number | null
        }
        Update: {
          category?: string
          color_hex?: string | null
          cost_per_unit?: number
          created_at?: string
          id?: number
          is_undyed?: boolean
          low_stock_threshold?: number
          name?: string
          quantity?: number
          supplier_name?: string
          supplier_phone?: string
          unit?: string
          updated_at?: string
          width_cm?: number | null
        }
        Relationships: []
      }
      orders: {
        Row: {
          channel: string
          created_at: string
          design_id: number | null
          design_name: string
          external_ref: string | null
          fabric_used: number
          id: string
          notes: string
          product_type: string
          quantity: number
          returned_to_ready_made: boolean
          size: string
          status: string
        }
        ComputedFields: never
        Insert: {
          channel?: string
          created_at?: string
          design_id?: number | null
          design_name?: string
          external_ref?: string | null
          fabric_used?: number
          id?: string
          notes?: string
          product_type: string
          quantity?: number
          returned_to_ready_made?: boolean
          size: string
          status?: string
        }
        Update: {
          channel?: string
          created_at?: string
          design_id?: number | null
          design_name?: string
          external_ref?: string | null
          fabric_used?: number
          id?: string
          notes?: string
          product_type?: string
          quantity?: number
          returned_to_ready_made?: boolean
          size?: string
          status?: string
        }
        Relationships: []
      }
      patterns: {
        Row: {
          active: boolean
          area_chart: NonNullable<Json>
          created_at: string
          hardware: NonNullable<Json>
          id: number
          name: string
          notes: string
          product_type: string
          source_url: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          area_chart?: NonNullable<Json>
          created_at?: string
          hardware?: NonNullable<Json>
          id?: number
          name: string
          notes?: string
          product_type?: string
          source_url?: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          area_chart?: NonNullable<Json>
          created_at?: string
          hardware?: NonNullable<Json>
          id?: number
          name?: string
          notes?: string
          product_type?: string
          source_url?: string
          updated_at?: string
        }
        Relationships: []
      }
      ready_made_inventory: {
        Row: {
          design_id: number
          design_name: string
          id: number
          product_type: string
          quantity: number
          size: string
          source: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          design_id: number
          design_name: string
          id?: number
          product_type: string
          quantity?: number
          size: string
          source?: string
          updated_at?: string
        }
        Update: {
          design_id?: number
          design_name?: string
          id?: number
          product_type?: string
          quantity?: number
          size?: string
          source?: string
          updated_at?: string
        }
        Relationships: []
      }
      stock_tasks: {
        Row: {
          channel_id: string
          created_at: string
          design_name: string
          done_at: string | null
          from_qty: number
          id: string
          listing_id: string | null
          product_type: string
          reason: string
          size: string
          sku: string
          status: string
          to_qty: number
        }
        ComputedFields: never
        Insert: {
          channel_id: string
          created_at?: string
          design_name?: string
          done_at?: string | null
          from_qty?: number
          id?: string
          listing_id?: string | null
          product_type?: string
          reason?: string
          size?: string
          sku?: string
          status?: string
          to_qty?: number
        }
        Update: {
          channel_id?: string
          created_at?: string
          design_name?: string
          done_at?: string | null
          from_qty?: number
          id?: string
          listing_id?: string | null
          product_type?: string
          reason?: string
          size?: string
          sku?: string
          status?: string
          to_qty?: number
        }
        Relationships: [
          {
            foreignKeyName: "stock_tasks_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      sync_log: {
        Row: {
          created_at: string
          direction: string
          http_status: number | null
          id: string
          levels_count: number
          message: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          direction?: string
          http_status?: number | null
          id?: string
          levels_count?: number
          message?: string
          status: string
        }
        Update: {
          created_at?: string
          direction?: string
          http_status?: number | null
          id?: string
          levels_count?: number
          message?: string
          status?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      add_ready_made_stock: {
        Args: {
          p_design_id: number
          p_product_type: string
          p_quantity: number
          p_size: string
        }
        Returns: number
      }
      consume_ready_made_stock: {
        Args: {
          p_channel: string
          p_design_id: number
          p_notes: string
          p_product_type: string
          p_quantity: number
          p_size: string
        }
        Returns: string
      }
      log_returned_order: {
        Args: {
          p_channel: string
          p_design_id: number
          p_external_ref?: string
          p_notes: string
          p_product_type: string
          p_quantity: number
          p_size: string
        }
        Returns: string
      }
      mark_order_returned: { Args: { p_order_id: string }; Returns: boolean }
    }
    Enums: {
      [_ in never]: never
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
  public: {
    Enums: {},
  },
} as const
