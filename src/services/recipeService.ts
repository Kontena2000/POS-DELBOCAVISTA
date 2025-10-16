import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type RecipeComponent = Database["public"]["Tables"]["recipe_components"]["Row"];
export type RecipeComponentInsert =
  Database["public"]["Tables"]["recipe_components"]["Insert"];

export interface RecipeComponentWithDetails extends RecipeComponent {
  supplier_product: {
    id: string;
    product_name: string;
    cost_price: number;
    unit_of_measure: string;
    supplier_id: string;
    supplier: {
      name: string;
    };
  };
  line_cost: number;
}

export interface RecipeDetails {
  menu_product_id: string;
  menu_product_name: string;
  components: RecipeComponentWithDetails[];
  total_cost: number;
  component_count: number;
}

export const recipeService = {
  async getRecipeComponents(menuProductId: string): Promise<RecipeComponentWithDetails[]> {
    const { data, error } = await supabase
      .from("recipe_components")
      .select(`
        *,
        supplier_product:supplier_products!recipe_components_supplier_product_id_fkey (
          id,
          product_name,
          cost_price,
          unit_of_measure,
          supplier_id,
          supplier:suppliers!supplier_products_supplier_id_fkey (
            name
          )
        )
      `)
      .eq("menu_product_id", menuProductId);

    if (error) throw error;

    const components = Array.isArray(data) ? data : [];
    return components.map(component => ({
      ...component,
      line_cost: component.quantity_used * component.supplier_product.cost_price
    })) as RecipeComponentWithDetails[];
  },

  async getRecipeDetails(menuProductId: string): Promise<RecipeDetails | null> {
    const { data: product, error: productError } = await supabase
      .from("menu_products")
      .select("id, name")
      .eq("id", menuProductId)
      .single();

    if (productError) throw productError;
    if (!product) return null;

    const components = await this.getRecipeComponents(menuProductId);
    const totalCost = components.reduce((sum, comp) => sum + comp.line_cost, 0);

    return {
      menu_product_id: product.id,
      menu_product_name: product.name,
      components,
      total_cost: totalCost,
      component_count: components.length
    };
  },

  async addRecipeComponent(component: RecipeComponentInsert): Promise<RecipeComponent> {
    const { data, error } = await supabase
      .from("recipe_components")
      .insert(component)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async updateRecipeComponent(
    menuProductId: string,
    supplierProductId: string,
    quantityUsed: number
  ): Promise<RecipeComponent> {
    const { data, error } = await supabase
      .from("recipe_components")
      .update({ quantity_used: quantityUsed })
      .eq("menu_product_id", menuProductId)
      .eq("supplier_product_id", supplierProductId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async removeRecipeComponent(
    menuProductId: string,
    supplierProductId: string
  ): Promise<void> {
    const { error } = await supabase
      .from("recipe_components")
      .delete()
      .eq("menu_product_id", menuProductId)
      .eq("supplier_product_id", supplierProductId);

    if (error) throw error;
  },

  async createRecipeComponents(menuProductId: string, components: { supplier_product_id: string; quantity_used: number }[]): Promise<void> {
    const toInsert = components.map(c => ({
      menu_product_id: menuProductId,
      ...c
    }));
    
    const { error } = await supabase
      .from("recipe_components")
      .insert(toInsert);

    if (error) throw error;
  },

  async bulkUpdateRecipe(
    menuProductId: string,
    components: RecipeComponentInsert[]
  ): Promise<void> {
    await supabase
      .from("recipe_components")
      .delete()
      .eq("menu_product_id", menuProductId);

    if (components.length > 0) {
      const { error } = await supabase
        .from("recipe_components")
        .insert(components);

      if (error) throw error;
    }
  },

  async calculateRecipeCost(menuProductId: string): Promise<number> {
    const components = await this.getRecipeComponents(menuProductId);
    return components.reduce((sum, comp) => sum + comp.line_cost, 0);
  },

  async deleteRecipeComponents(menuProductId: string): Promise<void> {
    const { error } = await supabase
      .from("recipe_components")
      .delete()
      .eq("menu_product_id", menuProductId);
    if (error) throw error;
  },

  async getRecipeProfitMargin(menuProductId: string): Promise<{ cost: number, price: number, margin: number }> {
    const [recipeDetails, menuProduct] = await Promise.all([
      this.getRecipeDetails(menuProductId),
      supabase
        .from("menu_products")
        .select("default_selling_price")
        .eq("id", menuProductId)
        .single()
    ]);

    if (!recipeDetails || !menuProduct.data) {
      throw new Error("Recipe or menu product not found");
    }

    const cost = recipeDetails.total_cost;
    const price = menuProduct.data.default_selling_price;
    const margin = price - cost;

    return { cost, price, margin };
  }
};
