import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type SupplierProduct = Database["public"]["Tables"]["supplier_products"]["Row"];
export type SupplierProductInsert =
  Database["public"]["Tables"]["supplier_products"]["Insert"];
export type SupplierProductUpdate =
  Database["public"]["Tables"]["supplier_products"]["Update"];

export interface SupplierProductWithSupplier extends SupplierProduct {
  supplier: {
    id: string;
    name: string;
    contact_name?: string;
    email?: string;
    phone?: string;
  };
}

export const supplierProductService = {
  async getProductsBySupplier(supplierId: string): Promise<SupplierProduct[]> {
    const { data, error } = await supabase
      .from("supplier_products")
      .select("*")
      .eq("supplier_id", supplierId)
      .order("product_name");

    if (error) throw error;
    return data || [];
  },

  async getAllSupplierProducts(): Promise<SupplierProductWithSupplier[]> {
    const { data, error } = await supabase
      .from("supplier_products")
      .select(`
        *,
        supplier:suppliers!supplier_products_supplier_id_fkey (
          id,
          name,
          contact_name,
          email,
          phone
        )
      `)
      .order("product_name");

    if (error) throw error;
    return data as SupplierProductWithSupplier[] || [];
  },

  async getSupplierProduct(productId: string): Promise<SupplierProductWithSupplier | null> {
    const { data, error } = await supabase
      .from("supplier_products")
      .select(`
        *,
        supplier:suppliers!supplier_products_supplier_id_fkey (
          id,
          name,
          contact_name,
          email,
          phone
        )
      `)
      .eq("id", productId)
      .single();

    if (error) throw error;
    return data as SupplierProductWithSupplier;
  },

  async createSupplierProduct(product: SupplierProductInsert): Promise<SupplierProduct> {
    const { data, error } = await supabase
      .from("supplier_products")
      .insert(product)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async updateSupplierProduct(
    productId: string,
    updates: SupplierProductUpdate
  ): Promise<SupplierProduct> {
    const { data, error } = await supabase
      .from("supplier_products")
      .update(updates)
      .eq("id", productId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async deleteSupplierProduct(productId: string): Promise<void> {
    const { error } = await supabase
      .from("supplier_products")
      .delete()
      .eq("id", productId);

    if (error) throw error;
  },

  async bulkCreateSupplierProducts(products: SupplierProductInsert[]): Promise<SupplierProduct[]> {
    const { data, error } = await supabase
      .from("supplier_products")
      .insert(products)
      .select();

    if (error) throw error;
    return data || [];
  },

  async updateProductPrice(productId: string, newPrice: number): Promise<SupplierProduct> {
    const { data, error } = await supabase
      .from("supplier_products")
      .update({ cost_price: newPrice })
      .eq("id", productId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async searchSupplierProducts(searchTerm: string): Promise<SupplierProductWithSupplier[]> {
    const { data, error } = await supabase
      .from("supplier_products")
      .select(`
        *,
        supplier:suppliers!supplier_products_supplier_id_fkey (
          id,
          name,
          contact_name,
          email,
          phone
        )
      `)
      .ilike("product_name", `%${searchTerm}%`)
      .order("product_name")
      .limit(50);

    if (error) throw error;
    return data as SupplierProductWithSupplier[] || [];
  },

  async getProductsUsedInRecipes(productId: string): Promise<Array<{
    menu_product_id: string;
    menu_product_name: string;
    quantity_used: number;
  }>> {
    const { data, error } = await supabase
      .from("recipe_components")
      .select(`
        menu_product_id,
        quantity_used,
        menu_product:menu_products!recipe_components_menu_product_id_fkey (
          name
        )
      `)
      .eq("supplier_product_id", productId);

    if (error) throw error;

    const components = Array.isArray(data) ? data : [];
    return components.map(item => ({
      menu_product_id: item.menu_product_id,
      menu_product_name: item.menu_product.name,
      quantity_used: item.quantity_used
    }));
  }
};
