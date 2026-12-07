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
  public: {
    Tables: {
      bank_accounts: {
        Row: {
          account_name: string
          account_number: string
          account_type: string
          bank_name: string
          beneficiary: string
          created_at: string
          currency: string
          iban: string
          id: string
          logo: string
          sort_order: number
          visible: boolean
        }
        Insert: {
          account_name?: string
          account_number: string
          account_type?: string
          bank_name: string
          beneficiary: string
          created_at?: string
          currency?: string
          iban?: string
          id?: string
          logo?: string
          sort_order?: number
          visible?: boolean
        }
        Update: {
          account_name?: string
          account_number?: string
          account_type?: string
          bank_name?: string
          beneficiary?: string
          created_at?: string
          currency?: string
          iban?: string
          id?: string
          logo?: string
          sort_order?: number
          visible?: boolean
        }
        Relationships: []
      }
      banners: {
        Row: {
          active: boolean
          button_text: string
          created_at: string
          end_date: string | null
          home: boolean
          id: string
          image_url: string
          link: string
          position: string
          size: string
          sort_order: number
          start_date: string | null
          style: string
          subtitle: string
          title: string
        }
        Insert: {
          active?: boolean
          button_text?: string
          created_at?: string
          end_date?: string | null
          home?: boolean
          id?: string
          image_url?: string
          link?: string
          position?: string
          size?: string
          sort_order?: number
          start_date?: string | null
          style?: string
          subtitle?: string
          title: string
        }
        Update: {
          active?: boolean
          button_text?: string
          created_at?: string
          end_date?: string | null
          home?: boolean
          id?: string
          image_url?: string
          link?: string
          position?: string
          size?: string
          sort_order?: number
          start_date?: string | null
          style?: string
          subtitle?: string
          title?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          created_at: string
          description: string
          english_name: string
          featured: boolean
          icon: string
          id: string
          image_url: string
          name: string
          parent_id: string | null
          sort_order: number
          visible: boolean
        }
        Insert: {
          created_at?: string
          description?: string
          english_name?: string
          featured?: boolean
          icon?: string
          id?: string
          image_url?: string
          name: string
          parent_id?: string | null
          sort_order?: number
          visible?: boolean
        }
        Update: {
          created_at?: string
          description?: string
          english_name?: string
          featured?: boolean
          icon?: string
          id?: string
          image_url?: string
          name?: string
          parent_id?: string | null
          sort_order?: number
          visible?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "categories_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          cost_price: number
          id: string
          image: string
          name: string
          order_id: string
          product_id: string | null
          qty: number
          sku: string
          unit_price: number
        }
        Insert: {
          cost_price?: number
          id?: string
          image?: string
          name: string
          order_id: string
          product_id?: string | null
          qty: number
          sku?: string
          unit_price: number
        }
        Update: {
          cost_price?: number
          id?: string
          image?: string
          name?: string
          order_id?: string
          product_id?: string | null
          qty?: number
          sku?: string
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          address: string
          bank_account_id: string | null
          city: string
          created_at: string
          customer_name: string
          id: string
          notes: string
          order_number: number
          phone: string
          receipt_path: string
          receipt_status: string
          rejection_reason: string
          status: string
          total: number
          transfer_reference: string
        }
        Insert: {
          address?: string
          bank_account_id?: string | null
          city?: string
          created_at?: string
          customer_name: string
          id?: string
          notes?: string
          order_number?: never
          phone: string
          receipt_path?: string
          receipt_status?: string
          rejection_reason?: string
          status?: string
          total?: number
          transfer_reference?: string
        }
        Update: {
          address?: string
          bank_account_id?: string | null
          city?: string
          created_at?: string
          customer_name?: string
          id?: string
          notes?: string
          order_number?: never
          phone?: string
          receipt_path?: string
          receipt_status?: string
          rejection_reason?: string
          status?: string
          total?: number
          transfer_reference?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_bank_account_id_fkey"
            columns: ["bank_account_id"]
            isOneToOne: false
            referencedRelation: "bank_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          active: boolean
          brand: string
          category_id: string | null
          cost_price: number
          created_at: string
          description: string
          featured: boolean
          id: string
          images: string[]
          is_new: boolean
          min_stock: number
          model: string
          name: string
          original_price: number
          price: number
          seo_description: string
          seo_title: string
          sku: string
          special: boolean
          specs: Json
          stock: number
          subcategory: string
          updated_at: string
          warranty: string
          warranty_details: string
        }
        Insert: {
          active?: boolean
          brand?: string
          category_id?: string | null
          cost_price?: number
          created_at?: string
          description?: string
          featured?: boolean
          id?: string
          images?: string[]
          is_new?: boolean
          min_stock?: number
          model?: string
          name: string
          original_price?: number
          price: number
          seo_description?: string
          seo_title?: string
          sku: string
          special?: boolean
          specs?: Json
          stock?: number
          subcategory?: string
          updated_at?: string
          warranty?: string
          warranty_details?: string
        }
        Update: {
          active?: boolean
          brand?: string
          category_id?: string | null
          cost_price?: number
          created_at?: string
          description?: string
          featured?: boolean
          id?: string
          images?: string[]
          is_new?: boolean
          min_stock?: number
          model?: string
          name?: string
          original_price?: number
          price?: number
          seo_description?: string
          seo_title?: string
          sku?: string
          special?: boolean
          specs?: Json
          stock?: number
          subcategory?: string
          updated_at?: string
          warranty?: string
          warranty_details?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          full_name: string
          id: string
        }
        Insert: {
          created_at?: string
          email?: string
          full_name?: string
          id: string
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string
          id?: string
        }
        Relationships: []
      }
      staff_permissions: {
        Row: {
          id: string
          permission: string
          user_id: string
        }
        Insert: {
          id?: string
          permission: string
          user_id: string
        }
        Update: {
          id?: string
          permission?: string
          user_id?: string
        }
        Relationships: []
      }
      stock_movements: {
        Row: {
          created_at: string
          created_by: string | null
          delta: number
          id: string
          note: string
          product_id: string
          type: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          delta: number
          id?: string
          note?: string
          product_id: string
          type: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          delta?: number
          id?: string
          note?: string
          product_id?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "stock_movements_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      store_settings: {
        Row: {
          accept_orders: boolean
          address: string
          currency: string
          email: string
          id: number
          logo_url: string
          low_stock_alerts: boolean
          phone: string
          store_name: string
          updated_at: string
          whatsapp: string
        }
        Insert: {
          accept_orders?: boolean
          address?: string
          currency?: string
          email?: string
          id?: number
          logo_url?: string
          low_stock_alerts?: boolean
          phone?: string
          store_name?: string
          updated_at?: string
          whatsapp?: string
        }
        Update: {
          accept_orders?: boolean
          address?: string
          currency?: string
          email?: string
          id?: number
          logo_url?: string
          low_stock_alerts?: boolean
          phone?: string
          store_name?: string
          updated_at?: string
          whatsapp?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_perm: { Args: { _perm: string; _user_id: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_staff: { Args: { _user_id: string }; Returns: boolean }
      place_order: {
        Args: {
          _address: string
          _bank_account_id: string
          _city: string
          _customer_name: string
          _items: Json
          _notes: string
          _phone: string
          _transfer_reference: string
        }
        Returns: number
      }
    }
    Enums: {
      app_role: "admin" | "staff"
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
    Enums: {
      app_role: ["admin", "staff"],
    },
  },
} as const
