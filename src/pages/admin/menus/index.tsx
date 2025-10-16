import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/AdminLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Plus, Edit, Trash2, ChefHat, DollarSign, Package, TrendingUp, AlertCircle } from "lucide-react";
import { useVenueStore } from "@/stores";
import { menuService, type Menu as VenueMenu, type MenuProduct, type MenuProductWithRecipe } from "@/services/menuService";
import { supplierService, type SupplierProduct } from "@/services/supplierService";
import { recipeService } from "@/services/recipeService";
import { useToast } from "@/hooks/use-toast";
import { useUserStore } from "@/stores/userStore";
import type { Venue, SupplierProduct as FullSupplierProduct } from "@/types";

interface RecipeIngredient {
  supplier_product_id: string;
  quantity_used: number;
  supplier_product?: FullSupplierProduct;
}

export default function MenusPage() {
  const { venues, fetchVenues } = useVenueStore();
  const { currentUser } = useUserStore();
  const { toast } = useToast();

  const [selectedVenue, setSelectedVenue] = useState<string>("");
  const [venueMenus, setVenueMenus] = useState<VenueMenu[]>([]);
  const [expandedMenus, setExpandedMenus] = useState<Set<string>>(new Set());
  const [menuProducts, setMenuProducts] = useState<Record<string, MenuProductWithRecipe[]>>({});
  
  // Menu creation
  const [isCreatingMenu, setIsCreatingMenu] = useState(false);
  const [newMenuName, setNewMenuName] = useState("");
  
  // Product builder/editor
  const [isProductDialogOpen, setIsProductDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<MenuProductWithRecipe | null>(null);
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [supplierProducts, setSupplierProducts] = useState<SupplierProduct[]>([]);
  const [productFormData, setProductFormData] = useState({
    name: "",
    description: "",
    image_url: "",
    category: "",
    default_selling_price: 0,
  });
  const [recipeIngredients, setRecipeIngredients] = useState<RecipeIngredient[]>([]);
  const [selectedSupplierProduct, setSelectedSupplierProduct] = useState<string>("");
  const [ingredientQuantity, setIngredientQuantity] = useState<number>(1);

  useEffect(() => {
    if (currentUser?.tenant_id) {
      fetchVenues(currentUser.tenant_id);
    }
  }, [fetchVenues, currentUser?.tenant_id]);

  useEffect(() => {
    if (selectedVenue) {
      loadMenusForVenue(selectedVenue);
    }
  }, [selectedVenue]);

  const loadMenusForVenue = async (venueId: string) => {
    try {
      const menus = await menuService.getMenusByVenue(venueId);
      setVenueMenus(menus);
      
      const productsMap: Record<string, MenuProductWithRecipe[]> = {};
      for (const menu of menus) {
        const assignments = await menuService.getMenuAssignments(menu.id);
        const productsWithRecipes = await Promise.all(
          assignments.map(product => menuService.getMenuProduct(product.id))
        );
        productsMap[menu.id] = productsWithRecipes.filter(p => p !== null) as MenuProductWithRecipe[];
      }
      setMenuProducts(productsMap);
    } catch (error) {
      console.error("Error loading menus:", error);
      toast({
        title: "Error",
        description: "Failed to load menus",
        variant: "destructive",
      });
    }
  };

  const handleCreateMenu = async () => {
    if (!selectedVenue || !newMenuName.trim()) return;

    try {
      const newMenu = await menuService.createMenu({
        name: newMenuName,
        venue_id: selectedVenue,
        is_active: false,
      });

      setVenueMenus([...venueMenus, newMenu]);
      setMenuProducts({ ...menuProducts, [newMenu.id]: [] });
      setNewMenuName("");
      setIsCreatingMenu(false);

      toast({
        title: "Success",
        description: "Menu created successfully",
      });
    } catch (error) {
      console.error("Error creating menu:", error);
      toast({
        title: "Error",
        description: "Failed to create menu",
        variant: "destructive",
      });
    }
  };

  const handleToggleMenuActive = async (menuId: string, currentStatus: boolean) => {
    try {
      const updatedMenu = await menuService.toggleMenuActive(menuId, !currentStatus);
      setVenueMenus(venueMenus.map(m => m.id === menuId ? updatedMenu : m));

      toast({
        title: "Success",
        description: `Menu ${!currentStatus ? "activated" : "deactivated"} successfully`,
      });
    } catch (error) {
      console.error("Error toggling menu status:", error);
      toast({
        title: "Error",
        description: "Failed to update menu status",
        variant: "destructive",
      });
    }
  };

  const handleDeleteMenu = async (menuId: string) => {
    if (!confirm("Are you sure you want to delete this menu? This will remove all product assignments.")) {
      return;
    }

    try {
      await menuService.deleteMenu(menuId);
      setVenueMenus(venueMenus.filter(m => m.id !== menuId));
      const newProducts = { ...menuProducts };
      delete newProducts[menuId];
      setMenuProducts(newProducts);

      toast({
        title: "Success",
        description: "Menu deleted successfully",
      });
    } catch (error) {
      console.error("Error deleting menu:", error);
      toast({
        title: "Error",
        description: "Failed to delete menu",
        variant: "destructive",
      });
    }
  };

  const openProductDialog = async (menuId: string, product?: MenuProductWithRecipe) => {
    setActiveMenuId(menuId);
    setEditingProduct(product || null);
    
    try {
      const products = await supplierService.getAllSupplierProducts();
      setSupplierProducts(products);
    } catch (error) {
      console.error("Error loading supplier products:", error);
      toast({
        title: "Error",
        description: "Failed to load supplier products",
        variant: "destructive",
      });
    }

    if (product) {
      setProductFormData({
        name: product.name,
        description: product.description || "",
        image_url: product.image_url || "",
        category: product.category || "",
        default_selling_price: product.default_selling_price,
      });
      
      const ingredients = product.recipe_components?.map(rc => ({
        supplier_product_id: rc.supplier_product_id,
        quantity_used: rc.quantity_used,
        supplier_product: rc.supplier_product,
      })) || [];
      setRecipeIngredients(ingredients);
    } else {
      setProductFormData({
        name: "",
        description: "",
        image_url: "",
        category: "",
        default_selling_price: 0,
      });
      setRecipeIngredients([]);
    }

    setIsProductDialogOpen(true);
  };

  const closeProductDialog = () => {
    setIsProductDialogOpen(false);
    setEditingProduct(null);
    setActiveMenuId(null);
    setRecipeIngredients([]);
    setSelectedSupplierProduct("");
    setIngredientQuantity(1);
  };

  const handleAddIngredient = () => {
    if (!selectedSupplierProduct || ingredientQuantity <= 0) return;

    const supplierProduct = supplierProducts.find(p => p.id === selectedSupplierProduct);
    if (!supplierProduct) return;

    const existingIndex = recipeIngredients.findIndex(
      ing => ing.supplier_product_id === selectedSupplierProduct
    );

    if (existingIndex >= 0) {
      const updated = [...recipeIngredients];
      updated[existingIndex].quantity_used = ingredientQuantity;
      setRecipeIngredients(updated);
    } else {
      setRecipeIngredients([
        ...recipeIngredients,
        {
          supplier_product_id: selectedSupplierProduct,
          quantity_used: ingredientQuantity,
          supplier_product: supplierProduct,
        },
      ]);
    }

    setSelectedSupplierProduct("");
    setIngredientQuantity(1);
  };

  const handleRemoveIngredient = (supplierProductId: string) => {
    setRecipeIngredients(recipeIngredients.filter(
      ing => ing.supplier_product_id !== supplierProductId
    ));
  };

  const calculateTotalCost = (): number => {
    return recipeIngredients.reduce((sum, ing) => {
      const cost = ing.supplier_product?.cost_price || 0;
      return sum + (cost * ing.quantity_used);
    }, 0);
  };

  const calculateProfitMargin = (): number => {
    const cost = calculateTotalCost();
    const price = productFormData.default_selling_price;
    if (price === 0) return 0;
    return ((price - cost) / price) * 100;
  };

  const handleSaveProduct = async () => {
    if (!activeMenuId || !productFormData.name.trim()) {
      toast({
        title: "Error",
        description: "Product name is required",
        variant: "destructive",
      });
      return;
    }

    if (recipeIngredients.length === 0) {
      toast({
        title: "Error",
        description: "Please add at least one ingredient",
        variant: "destructive",
      });
      return;
    }

    try {
      let productId: string;

      if (editingProduct) {
        await menuService.updateMenuProduct(editingProduct.id, productFormData);
        productId = editingProduct.id;
        
        await recipeService.deleteRecipeComponents(productId);
      } else {
        const newProduct = await menuService.createMenuProduct(productFormData);
        productId = newProduct.id;
        
        await menuService.assignProductToMenu(activeMenuId, productId);
      }

      await recipeService.createRecipeComponents(
        productId,
        recipeIngredients.map(ing => ({
          supplier_product_id: ing.supplier_product_id,
          quantity_used: ing.quantity_used,
        }))
      );

      if (selectedVenue) {
        await loadMenusForVenue(selectedVenue);
      }

      toast({
        title: "Success",
        description: editingProduct ? "Product updated successfully" : "Product created successfully",
      });

      closeProductDialog();
    } catch (error) {
      console.error("Error saving product:", error);
      toast({
        title: "Error",
        description: "Failed to save product",
        variant: "destructive",
      });
    }
  };

  const handleDeleteProduct = async (menuId: string, productId: string) => {
    if (!confirm("Are you sure you want to remove this product from the menu?")) {
      return;
    }

    try {
      await menuService.removeProductFromMenu(menuId, productId);
      
      if (selectedVenue) {
        await loadMenusForVenue(selectedVenue);
      }

      toast({
        title: "Success",
        description: "Product removed from menu",
      });
    } catch (error) {
      console.error("Error removing product:", error);
      toast({
        title: "Error",
        description: "Failed to remove product",
        variant: "destructive",
      });
    }
  };

  const toggleMenuExpanded = (menuId: string) => {
    const newExpanded = new Set(expandedMenus);
    if (newExpanded.has(menuId)) {
      newExpanded.delete(menuId);
    } else {
      newExpanded.add(menuId);
    }
    setExpandedMenus(newExpanded);
  };

  const totalCost = calculateTotalCost();
  const profitMargin = calculateProfitMargin();

  return (
    <AdminLayout>
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Menu Management</CardTitle>
                <CardDescription>Create menus and build products with recipes from supplier catalogs</CardDescription>
              </div>
              <div className="flex items-center gap-3">
                <Select value={selectedVenue} onValueChange={setSelectedVenue}>
                  <SelectTrigger className="w-[250px]">
                    <SelectValue placeholder="Select a venue" />
                  </SelectTrigger>
                  <SelectContent>
                    {venues.map(venue => (
                      <SelectItem key={venue.id} value={venue.id}>
                        {venue.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {selectedVenue && !isCreatingMenu && (
                  <Button onClick={() => setIsCreatingMenu(true)}>
                    <Plus className="w-4 h-4 mr-2" />
                    New Menu
                  </Button>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {!selectedVenue ? (
              <div className="text-center py-12 text-muted-foreground">
                <ChefHat className="w-16 h-16 mx-auto mb-4 opacity-20" />
                <p className="text-lg font-medium mb-2">Select a Venue</p>
                <p className="text-sm">Choose a venue to manage its menus and products</p>
              </div>
            ) : (
              <div className="space-y-4">
                {isCreatingMenu && (
                  <Card>
                    <CardContent className="pt-6">
                      <div className="flex gap-2">
                        <Input
                          placeholder="Menu name (e.g., Breakfast Menu)"
                          value={newMenuName}
                          onChange={(e) => setNewMenuName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handleCreateMenu();
                            if (e.key === "Escape") {
                              setIsCreatingMenu(false);
                              setNewMenuName("");
                            }
                          }}
                          autoFocus
                        />
                        <Button onClick={handleCreateMenu} disabled={!newMenuName.trim()}>
                          Create
                        </Button>
                        <Button 
                          variant="outline" 
                          onClick={() => {
                            setIsCreatingMenu(false);
                            setNewMenuName("");
                          }}
                        >
                          Cancel
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {venueMenus.length === 0 ? (
                  <Card>
                    <CardContent className="py-12 text-center text-muted-foreground">
                      <ChefHat className="w-12 h-12 mx-auto mb-3 opacity-50" />
                      <p>No menus created yet</p>
                      <p className="text-sm">Create your first menu to get started</p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-3">
                    {venueMenus.map((menu) => {
                      const products = menuProducts[menu.id] || [];
                      const isExpanded = expandedMenus.has(menu.id);

                      return (
                        <Card key={menu.id} className="overflow-hidden">
                          <div 
                            className="p-4 cursor-pointer hover:bg-accent/50 transition-colors"
                            onClick={() => toggleMenuExpanded(menu.id)}
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <ChefHat className="w-5 h-5 text-muted-foreground" />
                                <div>
                                  <h3 className="font-semibold">{menu.name}</h3>
                                  <p className="text-sm text-muted-foreground">
                                    {products.length} products
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <Badge variant={menu.is_active ? "default" : "outline"}>
                                  {menu.is_active ? "Active" : "Inactive"}
                                </Badge>
                                <Switch
                                  checked={menu.is_active}
                                  onCheckedChange={(checked) => handleToggleMenuActive(menu.id, menu.is_active)}
                                  onClick={(e) => e.stopPropagation()}
                                />
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openProductDialog(menu.id);
                                  }}
                                >
                                  <Plus className="w-4 h-4 mr-2" />
                                  Add Product
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteMenu(menu.id);
                                  }}
                                  className="text-destructive hover:text-destructive"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </div>
                            </div>
                          </div>

                          {isExpanded && products.length > 0 && (
                            <div className="border-t">
                              <Table>
                                <TableHeader>
                                  <TableRow>
                                    <TableHead>Product</TableHead>
                                    <TableHead>Category</TableHead>
                                    <TableHead className="text-right">Cost Price</TableHead>
                                    <TableHead className="text-right">Selling Price</TableHead>
                                    <TableHead className="text-right">Margin</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                  </TableRow>
                                </TableHeader>
                                <TableBody>
                                  {products.map((product) => {
                                    const cost = product.total_cost || 0;
                                    const price = product.default_selling_price;
                                    const margin = price > 0 ? ((price - cost) / price) * 100 : 0;

                                    return (
                                      <TableRow key={product.id}>
                                        <TableCell className="font-medium">{product.name}</TableCell>
                                        <TableCell>
                                          {product.category && (
                                            <Badge variant="outline">{product.category}</Badge>
                                          )}
                                        </TableCell>
                                        <TableCell className="text-right">${cost.toFixed(2)}</TableCell>
                                        <TableCell className="text-right font-semibold">${price.toFixed(2)}</TableCell>
                                        <TableCell className="text-right">
                                          <span className={margin < 0 ? "text-destructive font-semibold" : "text-green-600 font-semibold"}>
                                            {margin.toFixed(1)}%
                                          </span>
                                        </TableCell>
                                        <TableCell className="text-right">
                                          <div className="flex items-center justify-end gap-2">
                                            <Button
                                              variant="ghost"
                                              size="sm"
                                              onClick={() => openProductDialog(menu.id, product)}
                                            >
                                              <Edit className="w-4 h-4" />
                                            </Button>
                                            <Button
                                              variant="ghost"
                                              size="sm"
                                              onClick={() => handleDeleteProduct(menu.id, product.id)}
                                              className="text-destructive hover:text-destructive"
                                            >
                                              <Trash2 className="w-4 h-4" />
                                            </Button>
                                          </div>
                                        </TableCell>
                                      </TableRow>
                                    );
                                  })}
                                </TableBody>
                              </Table>
                            </div>
                          )}
                        </Card>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={isProductDialogOpen} onOpenChange={setIsProductDialogOpen}>
        <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingProduct ? "Edit Product" : "Create New Product"}</DialogTitle>
            <DialogDescription>
              Build your product by adding ingredients from supplier catalogs. Costs are calculated automatically.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            <div className="grid gap-4">
              <div className="space-y-2">
                <Label htmlFor="product-name">Product Name *</Label>
                <Input
                  id="product-name"
                  placeholder="e.g., Cheeseburger"
                  value={productFormData.name}
                  onChange={(e) => setProductFormData({ ...productFormData, name: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="product-description">Description</Label>
                <Textarea
                  id="product-description"
                  placeholder="Brief description of the product"
                  value={productFormData.description}
                  onChange={(e) => setProductFormData({ ...productFormData, description: e.target.value })}
                  rows={2}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="product-category">Category</Label>
                  <Input
                    id="product-category"
                    placeholder="e.g., Burgers"
                    value={productFormData.category}
                    onChange={(e) => setProductFormData({ ...productFormData, category: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="product-price">Selling Price *</Label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="product-price"
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      value={productFormData.default_selling_price || ""}
                      onChange={(e) => setProductFormData({ 
                        ...productFormData, 
                        default_selling_price: parseFloat(e.target.value) || 0 
                      })}
                      className="pl-9"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="border-t pt-4">
              <h3 className="font-semibold mb-3">Recipe Builder</h3>
              
              <div className="space-y-4">
                <div className="flex gap-2">
                  <div className="flex-1">
                    <Label htmlFor="ingredient-select">Select Ingredient</Label>
                    <Select value={selectedSupplierProduct} onValueChange={setSelectedSupplierProduct}>
                      <SelectTrigger id="ingredient-select">
                        <SelectValue placeholder="Choose from supplier catalog" />
                      </SelectTrigger>
                      <SelectContent>
                        {supplierProducts.length === 0 ? (
                          <div className="p-2 text-sm text-muted-foreground">
                            No supplier products available
                          </div>
                        ) : (
                          supplierProducts.map((product) => (
                            <SelectItem key={product.id} value={product.id}>
                              {product.product_name} - ${product.cost_price.toFixed(2)}/{product.unit_of_measure}
                            </SelectItem>
                          ))
                        )}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="w-32">
                    <Label htmlFor="ingredient-quantity">Quantity</Label>
                    <Input
                      id="ingredient-quantity"
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={ingredientQuantity}
                      onChange={(e) => setIngredientQuantity(parseFloat(e.target.value) || 1)}
                    />
                  </div>

                  <div className="flex items-end">
                    <Button
                      type="button"
                      onClick={handleAddIngredient}
                      disabled={!selectedSupplierProduct || ingredientQuantity <= 0}
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Add
                    </Button>
                  </div>
                </div>

                {recipeIngredients.length > 0 && (
                  <div className="space-y-2">
                    <Label>Ingredients ({recipeIngredients.length})</Label>
                    <ScrollArea className="h-[200px] border rounded-md p-3">
                      <div className="space-y-2">
                        {recipeIngredients.map((ingredient) => {
                          const product = ingredient.supplier_product;
                          if (!product) return null;

                          const lineCost = product.cost_price * ingredient.quantity_used;

                          return (
                            <div
                              key={ingredient.supplier_product_id}
                              className="flex items-center justify-between p-2 bg-accent rounded-md"
                            >
                              <div className="flex-1">
                                <p className="font-medium text-sm">{product.product_name}</p>
                                <p className="text-xs text-muted-foreground">
                                  {ingredient.quantity_used} {product.unit_of_measure} × ${product.cost_price.toFixed(2)} = ${lineCost.toFixed(2)}
                                </p>
                              </div>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleRemoveIngredient(ingredient.supplier_product_id)}
                                className="text-destructive hover:text-destructive"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          );
                        })}
                      </div>
                    </ScrollArea>
                  </div>
                )}
              </div>
            </div>

            <div className="border-t pt-4">
              <div className="grid grid-cols-3 gap-4">
                <Card>
                  <CardHeader className="pb-3">
                    <CardDescription className="text-xs">Total Cost</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold">${totalCost.toFixed(2)}</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardDescription className="text-xs">Selling Price</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold">${productFormData.default_selling_price.toFixed(2)}</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardDescription className="text-xs flex items-center gap-1">
                      Profit Margin
                      {profitMargin < 20 && profitMargin >= 0 && (
                        <AlertCircle className="w-3 h-3 text-amber-500" />
                      )}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className={`text-2xl font-bold ${profitMargin < 0 ? 'text-destructive' : profitMargin < 20 ? 'text-amber-500' : 'text-green-600'}`}>
                      {profitMargin.toFixed(1)}%
                    </p>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={closeProductDialog}>
              Cancel
            </Button>
            <Button 
              onClick={handleSaveProduct}
              disabled={!productFormData.name.trim() || recipeIngredients.length === 0}
            >
              <Package className="w-4 h-4 mr-2" />
              {editingProduct ? "Update Product" : "Save Product"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
