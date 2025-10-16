 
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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      ai_settings: {
        Row: {
          analysis_api_key: string | null
          analysis_instructions: string | null
          analysis_model: string | null
          analysis_provider: string | null
          created_at: string | null
          id: string
          image_generation_api_key: string | null
          image_generation_instructions: string | null
          image_generation_model: string | null
          image_generation_provider: string | null
          tenant_id: string
          updated_at: string | null
        }
        Insert: {
          analysis_api_key?: string | null
          analysis_instructions?: string | null
          analysis_model?: string | null
          analysis_provider?: string | null
          created_at?: string | null
          id?: string
          image_generation_api_key?: string | null
          image_generation_instructions?: string | null
          image_generation_model?: string | null
          image_generation_provider?: string | null
          tenant_id: string
          updated_at?: string | null
        }
        Update: {
          analysis_api_key?: string | null
          analysis_instructions?: string | null
          analysis_model?: string | null
          analysis_provider?: string | null
          created_at?: string | null
          id?: string
          image_generation_api_key?: string | null
          image_generation_instructions?: string | null
          image_generation_model?: string | null
          image_generation_provider?: string | null
          tenant_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          active: boolean | null
          color: string | null
          created_at: string | null
          description: string | null
          display_order: number | null
          icon: string | null
          id: string
          name: string
          tenant_id: string
          updated_at: string | null
        }
        Insert: {
          active?: boolean | null
          color?: string | null
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          icon?: string | null
          id?: string
          name: string
          tenant_id: string
          updated_at?: string | null
        }
        Update: {
          active?: boolean | null
          color?: string | null
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          icon?: string | null
          id?: string
          name?: string
          tenant_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "categories_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          billing_email: string
          created_at: string | null
          currency: string
          fixed_fee: number | null
          id: string
          legal_name: string | null
          management_fee_percentage: number | null
          name: string
          npwp: string | null
          tenant_id: string
          updated_at: string | null
        }
        Insert: {
          billing_email: string
          created_at?: string | null
          currency?: string
          fixed_fee?: number | null
          id?: string
          legal_name?: string | null
          management_fee_percentage?: number | null
          name: string
          npwp?: string | null
          tenant_id: string
          updated_at?: string | null
        }
        Update: {
          billing_email?: string
          created_at?: string | null
          currency?: string
          fixed_fee?: number | null
          id?: string
          legal_name?: string | null
          management_fee_percentage?: number | null
          name?: string
          npwp?: string | null
          tenant_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "clients_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_items: {
        Row: {
          id: string
          last_updated_at: string | null
          quantity_on_hand: number
          supplier_product_id: string
          venue_id: string
        }
        Insert: {
          id?: string
          last_updated_at?: string | null
          quantity_on_hand?: number
          supplier_product_id: string
          venue_id: string
        }
        Update: {
          id?: string
          last_updated_at?: string | null
          quantity_on_hand?: number
          supplier_product_id?: string
          venue_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_items_supplier_product_id_fkey"
            columns: ["supplier_product_id"]
            isOneToOne: false
            referencedRelation: "supplier_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_items_venue_id_fkey"
            columns: ["venue_id"]
            isOneToOne: false
            referencedRelation: "venues"
            referencedColumns: ["id"]
          },
        ]
      }
      management_invoice_lines: {
        Row: {
          amount: number
          created_at: string | null
          description: string
          id: string
          invoice_id: string
          line_type: string
          metadata: Json | null
          quantity: number
          rate: number
          venue_id: string | null
        }
        Insert: {
          amount: number
          created_at?: string | null
          description: string
          id?: string
          invoice_id: string
          line_type: string
          metadata?: Json | null
          quantity: number
          rate: number
          venue_id?: string | null
        }
        Update: {
          amount?: number
          created_at?: string | null
          description?: string
          id?: string
          invoice_id?: string
          line_type?: string
          metadata?: Json | null
          quantity?: number
          rate?: number
          venue_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "management_invoice_lines_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "management_invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "management_invoice_lines_venue_id_fkey"
            columns: ["venue_id"]
            isOneToOne: false
            referencedRelation: "venues"
            referencedColumns: ["id"]
          },
        ]
      }
      management_invoices: {
        Row: {
          client_id: string
          created_at: string | null
          currency: string
          due_date: string | null
          id: string
          invoice_number: string
          paid_at: string | null
          period_end: string
          period_start: string
          sent_at: string | null
          status: string
          subtotal: number
          tax: number | null
          total: number
          updated_at: string | null
        }
        Insert: {
          client_id: string
          created_at?: string | null
          currency?: string
          due_date?: string | null
          id?: string
          invoice_number: string
          paid_at?: string | null
          period_end: string
          period_start: string
          sent_at?: string | null
          status?: string
          subtotal: number
          tax?: number | null
          total: number
          updated_at?: string | null
        }
        Update: {
          client_id?: string
          created_at?: string | null
          currency?: string
          due_date?: string | null
          id?: string
          invoice_number?: string
          paid_at?: string | null
          period_end?: string
          period_start?: string
          sent_at?: string | null
          status?: string
          subtotal?: number
          tax?: number | null
          total?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "management_invoices_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      menu_assignments: {
        Row: {
          menu_id: string
          menu_product_id: string
        }
        Insert: {
          menu_id: string
          menu_product_id: string
        }
        Update: {
          menu_id?: string
          menu_product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "menu_assignments_menu_id_fkey"
            columns: ["menu_id"]
            isOneToOne: false
            referencedRelation: "menus"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "menu_assignments_menu_product_id_fkey"
            columns: ["menu_product_id"]
            isOneToOne: false
            referencedRelation: "menu_products"
            referencedColumns: ["id"]
          },
        ]
      }
      menu_products: {
        Row: {
          category: string | null
          created_at: string | null
          default_selling_price: number
          description: string | null
          id: string
          image_url: string | null
          is_active: boolean
          name: string
          updated_at: string | null
        }
        Insert: {
          category?: string | null
          created_at?: string | null
          default_selling_price: number
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          name: string
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          default_selling_price?: number
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      menus: {
        Row: {
          created_at: string | null
          id: string
          is_active: boolean
          name: string
          venue_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_active?: boolean
          name: string
          venue_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          is_active?: boolean
          name?: string
          venue_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "menus_venue_id_fkey"
            columns: ["venue_id"]
            isOneToOne: false
            referencedRelation: "venues"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          content: string
          created_at: string | null
          id: string
          order_id: string | null
          priority: string
          read_by: string[] | null
          sender_id: string
          title: string
          type: string
          updated_at: string | null
          venue_id: string
        }
        Insert: {
          content: string
          created_at?: string | null
          id?: string
          order_id?: string | null
          priority?: string
          read_by?: string[] | null
          sender_id: string
          title: string
          type: string
          updated_at?: string | null
          venue_id: string
        }
        Update: {
          content?: string
          created_at?: string | null
          id?: string
          order_id?: string | null
          priority?: string
          read_by?: string[] | null
          sender_id?: string
          title?: string
          type?: string
          updated_at?: string | null
          venue_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_venue_id_fkey"
            columns: ["venue_id"]
            isOneToOne: false
            referencedRelation: "venues"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          created_at: string | null
          id: string
          notes: string | null
          order_id: string
          product_id: string | null
          product_name: string
          quantity: number
          total_price: number
          unit_price: number
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          notes?: string | null
          order_id: string
          product_id?: string | null
          product_name: string
          quantity: number
          total_price: number
          unit_price: number
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          notes?: string | null
          order_id?: string
          product_id?: string | null
          product_name?: string
          quantity?: number
          total_price?: number
          unit_price?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_order"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          created_at: string | null
          created_by: string
          guest_count: number | null
          id: string
          item_count: number
          items: Json
          order_type: string
          service_charge: number | null
          status: string
          subtotal: number
          table_location: Json | null
          tax: number | null
          total: number
          updated_at: string | null
          venue_id: string
        }
        Insert: {
          created_at?: string | null
          created_by: string
          guest_count?: number | null
          id?: string
          item_count: number
          items: Json
          order_type: string
          service_charge?: number | null
          status?: string
          subtotal: number
          table_location?: Json | null
          tax?: number | null
          total: number
          updated_at?: string | null
          venue_id: string
        }
        Update: {
          created_at?: string | null
          created_by?: string
          guest_count?: number | null
          id?: string
          item_count?: number
          items?: Json
          order_type?: string
          service_charge?: number | null
          status?: string
          subtotal?: number
          table_location?: Json | null
          tax?: number | null
          total?: number
          updated_at?: string | null
          venue_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_venue_id_fkey"
            columns: ["venue_id"]
            isOneToOne: false
            referencedRelation: "venues"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          created_at: string | null
          id: string
          order_id: string
          payment_method: string
          processed_at: string | null
          processed_by: string
          status: string
          transaction_id: string | null
          venue_id: string
        }
        Insert: {
          amount: number
          created_at?: string | null
          id?: string
          order_id: string
          payment_method: string
          processed_at?: string | null
          processed_by: string
          status?: string
          transaction_id?: string | null
          venue_id: string
        }
        Update: {
          amount?: number
          created_at?: string | null
          id?: string
          order_id?: string
          payment_method?: string
          processed_at?: string | null
          processed_by?: string
          status?: string
          transaction_id?: string | null
          venue_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_processed_by_fkey"
            columns: ["processed_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_venue_id_fkey"
            columns: ["venue_id"]
            isOneToOne: false
            referencedRelation: "venues"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          active: boolean | null
          category: string
          cost: number | null
          created_at: string | null
          current_stock: number | null
          description: string | null
          id: string
          image_url: string | null
          max_stock_threshold: number | null
          min_stock_threshold: number | null
          name: string
          price: number
          recipe: Json | null
          stock_control: boolean | null
          tenant_id: string
          unit: string | null
          updated_at: string | null
          venue_ids: string[]
        }
        Insert: {
          active?: boolean | null
          category: string
          cost?: number | null
          created_at?: string | null
          current_stock?: number | null
          description?: string | null
          id?: string
          image_url?: string | null
          max_stock_threshold?: number | null
          min_stock_threshold?: number | null
          name: string
          price: number
          recipe?: Json | null
          stock_control?: boolean | null
          tenant_id: string
          unit?: string | null
          updated_at?: string | null
          venue_ids?: string[]
        }
        Update: {
          active?: boolean | null
          category?: string
          cost?: number | null
          created_at?: string | null
          current_stock?: number | null
          description?: string | null
          id?: string
          image_url?: string | null
          max_stock_threshold?: number | null
          min_stock_threshold?: number | null
          name?: string
          price?: number
          recipe?: Json | null
          stock_control?: boolean | null
          tenant_id?: string
          unit?: string | null
          updated_at?: string | null
          venue_ids?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "products_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string | null
          email: string | null
          full_name: string | null
          id: string
          updated_at: string | null
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string | null
          email?: string | null
          full_name?: string | null
          id: string
          updated_at?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string | null
          email?: string | null
          full_name?: string | null
          id?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      purchase_order_items: {
        Row: {
          created_at: string | null
          id: string
          purchase_order_id: string
          quantity_to_order: number
          supplier_product_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          purchase_order_id: string
          quantity_to_order: number
          supplier_product_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          purchase_order_id?: string
          quantity_to_order?: number
          supplier_product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "purchase_order_items_purchase_order_id_fkey"
            columns: ["purchase_order_id"]
            isOneToOne: false
            referencedRelation: "purchase_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_order_items_supplier_product_id_fkey"
            columns: ["supplier_product_id"]
            isOneToOne: false
            referencedRelation: "supplier_products"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_orders: {
        Row: {
          created_at: string | null
          created_by: string
          expected_delivery: string | null
          id: string
          notes: string | null
          order_date: string | null
          order_number: string
          received_date: string | null
          status: string
          subtotal: number
          supplier_id: string
          tax: number | null
          total: number
          updated_at: string | null
          venue_id: string
        }
        Insert: {
          created_at?: string | null
          created_by: string
          expected_delivery?: string | null
          id?: string
          notes?: string | null
          order_date?: string | null
          order_number: string
          received_date?: string | null
          status?: string
          subtotal: number
          supplier_id: string
          tax?: number | null
          total: number
          updated_at?: string | null
          venue_id: string
        }
        Update: {
          created_at?: string | null
          created_by?: string
          expected_delivery?: string | null
          id?: string
          notes?: string | null
          order_date?: string | null
          order_number?: string
          received_date?: string | null
          status?: string
          subtotal?: number
          supplier_id?: string
          tax?: number | null
          total?: number
          updated_at?: string | null
          venue_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "purchase_orders_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_orders_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_orders_venue_id_fkey"
            columns: ["venue_id"]
            isOneToOne: false
            referencedRelation: "venues"
            referencedColumns: ["id"]
          },
        ]
      }
      recipe_components: {
        Row: {
          menu_product_id: string
          quantity_used: number
          supplier_product_id: string
        }
        Insert: {
          menu_product_id: string
          quantity_used: number
          supplier_product_id: string
        }
        Update: {
          menu_product_id?: string
          quantity_used?: number
          supplier_product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "recipe_components_menu_product_id_fkey"
            columns: ["menu_product_id"]
            isOneToOne: false
            referencedRelation: "menu_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recipe_components_supplier_product_id_fkey"
            columns: ["supplier_product_id"]
            isOneToOne: false
            referencedRelation: "supplier_products"
            referencedColumns: ["id"]
          },
        ]
      }
      shifts: {
        Row: {
          created_at: string | null
          id: string
          planned_end: string
          planned_start: string
          role: string
          updated_at: string | null
          user_id: string
          venue_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          planned_end: string
          planned_start: string
          role: string
          updated_at?: string | null
          user_id: string
          venue_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          planned_end?: string
          planned_start?: string
          role?: string
          updated_at?: string | null
          user_id?: string
          venue_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shifts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shifts_venue_id_fkey"
            columns: ["venue_id"]
            isOneToOne: false
            referencedRelation: "venues"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_products: {
        Row: {
          cost_price: number
          created_at: string | null
          id: string
          product_name: string
          reorder_level: number
          sku: string | null
          supplier_id: string
          unit_of_measure: string
        }
        Insert: {
          cost_price: number
          created_at?: string | null
          id?: string
          product_name: string
          reorder_level?: number
          sku?: string | null
          supplier_id: string
          unit_of_measure: string
        }
        Update: {
          cost_price?: number
          created_at?: string | null
          id?: string
          product_name?: string
          reorder_level?: number
          sku?: string | null
          supplier_id?: string
          unit_of_measure?: string
        }
        Relationships: [
          {
            foreignKeyName: "supplier_products_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      suppliers: {
        Row: {
          active: boolean | null
          address: string | null
          assignment_level: string
          auto_order_day: string | null
          auto_order_enabled: boolean | null
          auto_order_threshold: number | null
          client_id: string | null
          contact_name: string | null
          created_at: string | null
          email: string | null
          id: string
          name: string
          notes: string | null
          payment_terms: string | null
          phone: string | null
          price_list: Json | null
          tax_id: string | null
          tenant_id: string
          updated_at: string | null
          venue_id: string | null
        }
        Insert: {
          active?: boolean | null
          address?: string | null
          assignment_level: string
          auto_order_day?: string | null
          auto_order_enabled?: boolean | null
          auto_order_threshold?: number | null
          client_id?: string | null
          contact_name?: string | null
          created_at?: string | null
          email?: string | null
          id?: string
          name: string
          notes?: string | null
          payment_terms?: string | null
          phone?: string | null
          price_list?: Json | null
          tax_id?: string | null
          tenant_id: string
          updated_at?: string | null
          venue_id?: string | null
        }
        Update: {
          active?: boolean | null
          address?: string | null
          assignment_level?: string
          auto_order_day?: string | null
          auto_order_enabled?: boolean | null
          auto_order_threshold?: number | null
          client_id?: string | null
          contact_name?: string | null
          created_at?: string | null
          email?: string | null
          id?: string
          name?: string
          notes?: string | null
          payment_terms?: string | null
          phone?: string | null
          price_list?: Json | null
          tax_id?: string | null
          tenant_id?: string
          updated_at?: string | null
          venue_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "suppliers_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "suppliers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "suppliers_venue_id_fkey"
            columns: ["venue_id"]
            isOneToOne: false
            referencedRelation: "venues"
            referencedColumns: ["id"]
          },
        ]
      }
      tenants: {
        Row: {
          created_at: string | null
          id: string
          name: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          name: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      timesheets: {
        Row: {
          allocation_splits: Json | null
          approved_at: string | null
          approved_by: string | null
          breaks_minutes: number | null
          client_id: string
          clock_in: string
          clock_out: string | null
          created_at: string | null
          hourly_rate: number
          id: string
          role: string
          status: string
          updated_at: string | null
          user_id: string
          venue_id: string
        }
        Insert: {
          allocation_splits?: Json | null
          approved_at?: string | null
          approved_by?: string | null
          breaks_minutes?: number | null
          client_id: string
          clock_in: string
          clock_out?: string | null
          created_at?: string | null
          hourly_rate: number
          id?: string
          role: string
          status?: string
          updated_at?: string | null
          user_id: string
          venue_id: string
        }
        Update: {
          allocation_splits?: Json | null
          approved_at?: string | null
          approved_by?: string | null
          breaks_minutes?: number | null
          client_id?: string
          clock_in?: string
          clock_out?: string | null
          created_at?: string | null
          hourly_rate?: number
          id?: string
          role?: string
          status?: string
          updated_at?: string | null
          user_id?: string
          venue_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "timesheets_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "timesheets_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "timesheets_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "timesheets_venue_id_fkey"
            columns: ["venue_id"]
            isOneToOne: false
            referencedRelation: "venues"
            referencedColumns: ["id"]
          },
        ]
      }
      users: {
        Row: {
          active: boolean | null
          assigned_venues: string[] | null
          auth_user_id: string | null
          created_at: string | null
          default_venue_id: string | null
          email: string | null
          hire_date: string | null
          hospitality_role: string | null
          hourly_rate: number | null
          id: string
          is_station: boolean | null
          kds_config: Json | null
          name: string
          phone: string | null
          pin: string | null
          role: string
          station_type: string | null
          tenant_id: string
          updated_at: string | null
        }
        Insert: {
          active?: boolean | null
          assigned_venues?: string[] | null
          auth_user_id?: string | null
          created_at?: string | null
          default_venue_id?: string | null
          email?: string | null
          hire_date?: string | null
          hospitality_role?: string | null
          hourly_rate?: number | null
          id?: string
          is_station?: boolean | null
          kds_config?: Json | null
          name: string
          phone?: string | null
          pin?: string | null
          role: string
          station_type?: string | null
          tenant_id: string
          updated_at?: string | null
        }
        Update: {
          active?: boolean | null
          assigned_venues?: string[] | null
          auth_user_id?: string | null
          created_at?: string | null
          default_venue_id?: string | null
          email?: string | null
          hire_date?: string | null
          hospitality_role?: string | null
          hourly_rate?: number | null
          id?: string
          is_station?: boolean | null
          kds_config?: Json | null
          name?: string
          phone?: string | null
          pin?: string | null
          role?: string
          station_type?: string | null
          tenant_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "users_default_venue_id_fkey"
            columns: ["default_venue_id"]
            isOneToOne: false
            referencedRelation: "venues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "users_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      venues: {
        Row: {
          client_id: string
          created_at: string | null
          floor_plan: Json | null
          id: string
          kiosk_mode_enabled: boolean | null
          name: string
          service_charge_rate: number | null
          tax_rate: number | null
          tenant_id: string | null
          timezone: string
          updated_at: string | null
          xendit_api_key: string | null
        }
        Insert: {
          client_id: string
          created_at?: string | null
          floor_plan?: Json | null
          id?: string
          kiosk_mode_enabled?: boolean | null
          name: string
          service_charge_rate?: number | null
          tax_rate?: number | null
          tenant_id?: string | null
          timezone?: string
          updated_at?: string | null
          xendit_api_key?: string | null
        }
        Update: {
          client_id?: string
          created_at?: string | null
          floor_plan?: Json | null
          id?: string
          kiosk_mode_enabled?: boolean | null
          name?: string
          service_charge_rate?: number | null
          tax_rate?: number | null
          tenant_id?: string | null
          timezone?: string
          updated_at?: string | null
          xendit_api_key?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "venues_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "venues_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_user_role: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_user_tenant_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_user_venues: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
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
  public: {
    Enums: {},
  },
} as const
