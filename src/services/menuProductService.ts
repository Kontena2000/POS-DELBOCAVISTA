
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type MenuProduct = Database["public"]["Tables"]["menu_products"]["Row"];
export type MenuProductInsert = Database["public"]["Tables"]["menu_products"]["Insert"];
export type MenuProductUpdate = Database["public"]["Tables"]["menu_products"]["Update"];

export const menuProductService = {
  /**
   * Get all menu products with optional filtering
   */
  async getMenuProducts(filters?: {
    category?: string;
    isActive?: boolean;
    searchTerm?: string;
  }) {
    let query = supabase
      .from("menu_products")
      .select("*")
      .order("name", { ascending: true });

    if (filters?.category) {
      query = query.eq("category", filters.category);
    }

    if (filters?.isActive !== undefined) {
      query = query.eq("is_active", filters.isActive);
    }

    if (filters?.searchTerm) {
      query = query.ilike("name", `%${filters.searchTerm}%`);
    }

    const { data, error } = await query;

    if (error) throw error;
    return (data || []) as MenuProduct[];
  },

  /**
   * Get a single menu product by ID
   */
  async getMenuProductById(id: string) {
    const { data, error } = await supabase
      .from("menu_products")
      .select("*")
      .eq("id", id)
      .single();

    if (error) throw error;
    return data as MenuProduct;
  },

  /**
   * Create a new menu product
   */
  async createMenuProduct(product: MenuProductInsert) {
    const { data, error } = await supabase
      .from("menu_products")
      .insert([product])
      .select()
      .single();

    if (error) throw error;
    return data as MenuProduct;
  },

  /**
   * Update an existing menu product
   */
  async updateMenuProduct(id: string, updates: MenuProductUpdate) {
    const { data, error } = await supabase
      .from("menu_products")
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
    return data as MenuProduct;
  },

  /**
   * Delete a menu product
   */
  async deleteMenuProduct(id: string) {
    const { error } = await supabase
      .from("menu_products")
      .delete()
      .eq("id", id);

    if (error) throw error;
    return true;
  },

  /**
   * Toggle menu product active status
   */
  async toggleMenuProductStatus(id: string, isActive: boolean) {
    return this.updateMenuProduct(id, { is_active: isActive });
  },

  /**
   * Get all unique categories from menu products
   */
  async getCategories() {
    const { data, error } = await supabase
      .from("menu_products")
      .select("category")
      .not("category", "is", null);

    if (error) throw error;

    const categories = Array.from(
      new Set(data?.map((item) => item.category).filter(Boolean))
    ).sort();

    return categories as string[];
  },
};
