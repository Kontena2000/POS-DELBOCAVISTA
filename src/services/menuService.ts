import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import type { SupplierProduct } from "./supplierService";

export type Menu = Database["public"]["Tables"]["menus"]["Row"];
export type MenuInsert = Database["public"]["Tables"]["menus"]["Insert"];
export type MenuUpdate = Database["public"]["Tables"]["menus"]["Update"];

export type MenuProduct = Database["public"]["Tables"]["menu_products"]["Row"];
export type MenuProductInsert = Database["public"]["Tables"]["menu_products"]["Insert"];
export type MenuProductUpdate = Database["public"]["Tables"]["menu_products"]["Update"];

export type MenuAssignment = Database["public"]["Tables"]["menu_assignments"]["Row"];
export type MenuAssignmentInsert = Database["public"]["Tables"]["menu_assignments"]["Insert"];

export interface MenuWithProducts extends Menu {
  menu_assignments: Array<{
    menu_product: MenuProduct & {
      recipe_components: Array<{
        supplier_product: {
          product_name: string;
          cost_price: number;
          unit_of_measure: string;
        };
        quantity_used: number;
      }>;
    };
  }>;
}

export interface MenuProductWithRecipe extends MenuProduct {
  recipe_components: Array<{
    supplier_product_id: string;
    quantity_used: number;
    supplier_product: SupplierProduct;
  }>;
  total_cost?: number;
}

export const menuService = {
  async getMenusByVenue(venueId: string): Promise<Menu[]> {
    const { data, error } = await supabase
      .from("menus")
      .select("*")
      .eq("venue_id", venueId)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async getActiveMenusByVenue(venueId: string): Promise<Menu[]> {
    const { data, error } = await supabase
      .from("menus")
      .select("*")
      .eq("venue_id", venueId)
      .eq("is_active", true)
      .order("name");

    if (error) throw error;
    return data || [];
  },

  async getMenuWithProducts(menuId: string): Promise<MenuWithProducts | null> {
    const { data, error } = await supabase
      .from("menus")
      .select(`
        *,
        menu_assignments!menu_assignments_menu_id_fkey (
          menu_product:menu_products!menu_assignments_menu_product_id_fkey (
            *,
            recipe_components!recipe_components_menu_product_id_fkey (
              quantity_used,
              supplier_product:supplier_products!recipe_components_supplier_product_id_fkey (
                product_name,
                cost_price,
                unit_of_measure
              )
            )
          )
        )
      `)
      .eq("id", menuId)
      .single();

    if (error) throw error;
    return data as MenuWithProducts;
  },

  async createMenu(menu: MenuInsert): Promise<Menu> {
    const { data, error } = await supabase
      .from("menus")
      .insert(menu)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async updateMenu(menuId: string, updates: MenuUpdate): Promise<Menu> {
    const { data, error } = await supabase
      .from("menus")
      .update(updates)
      .eq("id", menuId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async deleteMenu(menuId: string): Promise<void> {
    const { error } = await supabase
      .from("menus")
      .delete()
      .eq("id", menuId);

    if (error) throw error;
  },

  async toggleMenuActive(menuId: string, isActive: boolean): Promise<Menu> {
    const { data, error } = await supabase
      .from("menus")
      .update({ is_active: isActive })
      .eq("id", menuId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async getAllMenuProducts(): Promise<MenuProduct[]> {
    const { data, error } = await supabase
      .from("menu_products")
      .select("*")
      .order("name");

    if (error) throw error;
    return data || [];
  },

  async getMenuProduct(productId: string): Promise<MenuProductWithRecipe | null> {
    const { data, error } = await supabase
      .from("menu_products")
      .select(`
        *,
        recipe_components!recipe_components_menu_product_id_fkey (
          supplier_product_id,
          quantity_used,
          supplier_product:supplier_products!recipe_components_supplier_product_id_fkey (*)
        )
      `)
      .eq("id", productId)
      .single();

    if (error) throw error;
    
    if (data && data.recipe_components) {
      const recipeComponents = Array.isArray(data.recipe_components) ? data.recipe_components : [];
      const totalCost = recipeComponents.reduce((sum, component) => {
        // Ensure supplier_product and cost_price exist
        const cost = component.supplier_product?.cost_price ?? 0;
        return sum + (component.quantity_used * cost);
      }, 0);
      
      return { ...data, total_cost: totalCost } as MenuProductWithRecipe;
    }
    
    return data as MenuProductWithRecipe;
  },

  async createMenuProduct(product: MenuProductInsert): Promise<MenuProduct> {
    const { data, error } = await supabase
      .from("menu_products")
      .insert(product)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async updateMenuProduct(productId: string, updates: MenuProductUpdate): Promise<MenuProduct> {
    const { data, error } = await supabase
      .from("menu_products")
      .update(updates)
      .eq("id", productId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async deleteMenuProduct(productId: string): Promise<void> {
    const { error } = await supabase
      .from("menu_products")
      .delete()
      .eq("id", productId);

    if (error) throw error;
  },

  async getMenuAssignments(menuId: string): Promise<MenuProduct[]> {
    const { data, error } = await supabase
      .from("menu_assignments")
      .select(`
        menu_product:menu_products!menu_assignments_menu_product_id_fkey (*)
      `)
      .eq("menu_id", menuId);

    if (error) throw error;
    return data?.map(item => item.menu_product) || [];
  },

  async assignProductToMenu(menuId: string, menuProductId: string): Promise<void> {
    const { error } = await supabase
      .from("menu_assignments")
      .insert({ menu_id: menuId, menu_product_id: menuProductId });

    if (error) throw error;
  },

  async removeProductFromMenu(menuId: string, menuProductId: string): Promise<void> {
    const { error } = await supabase
      .from("menu_assignments")
      .delete()
      .eq("menu_id", menuId)
      .eq("menu_product_id", menuProductId);

    if (error) throw error;
  },

  async bulkAssignProducts(menuId: string, productIds: string[]): Promise<void> {
    const assignments = productIds.map(productId => ({
      menu_id: menuId,
      menu_product_id: productId
    }));

    const { error } = await supabase
      .from("menu_assignments")
      .insert(assignments);

    if (error) throw error;
  },

  async calculateMenuProductCost(productId: string): Promise<number> {
    const product = await this.getMenuProduct(productId);
    return product?.total_cost || 0;
  }
};
