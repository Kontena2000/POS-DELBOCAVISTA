import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type TCategory = Database["public"]["Tables"]["categories"]["Row"];
type CategoryInsert = Database["public"]["Tables"]["categories"]["Insert"];
type CategoryUpdate = Database["public"]["Tables"]["categories"]["Update"];

export const categoryService = {
  async getCategories(tenantId: string) {
    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .eq("tenant_id", tenantId)
      .eq("active", true)
      .order("display_order", { ascending: true });

    if (error) throw error;
    return data as TCategory[];
  },

  async getCategoryById(id: string) {
    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .eq("id", id)
      .single();

    if (error) throw error;
    return data as TCategory;
  },

  async createCategory(category: CategoryInsert) {
    const { data, error } = await supabase
      .from("categories")
      .insert([category])
      .select()
      .single();

    if (error) throw error;
    return data as TCategory;
  },

  async updateCategory(id: string, updates: CategoryUpdate) {
    const { data, error } = await supabase
      .from("categories")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
    return data as TCategory;
  },

  async deleteCategory(id: string) {
    const { error } = await supabase
      .from("categories")
      .update({ active: false })
      .eq("id", id);

    if (error) throw error;
    return true;
  },

  async reorderCategories(categoryIds: string[]) {
    const updates = categoryIds.map((id, index) => 
      supabase
        .from("categories")
        .update({ display_order: index })
        .eq("id", id)
    );

    const results = await Promise.all(updates);
    const firstError = results.find(res => res.error);

    if (firstError?.error) {
      throw firstError.error;
    }

    return true;
  }
};
