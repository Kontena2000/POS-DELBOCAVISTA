import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Plus, Search, Edit, Trash2, ChefHat, Receipt, TrendingUp, Percent } from "lucide-react";
import { menuProductService, type MenuProduct } from "@/services/menuProductService";
import { recipeService, type RecipeComponentWithDetails } from "@/services/recipeService";
import { supplierProductService } from "@/services/supplierProductService";
import { menuService } from "@/services/menuService";
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay";
import { useToast } from "@/hooks/use-toast";
import { useVenueStore } from "@/stores";

interface SupplierProduct {
  id: string;
  product_name: string;
  cost_price: number;
  unit_of_measure: string;
  supplier_id: string;
  supplier: { name: string };
}

export default function MenuProductsPage() {
  const [menuProducts, setMenuProducts] = useState<MenuProduct[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<MenuProduct[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [recipeDialogOpen, setRecipeDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<MenuProduct | null>(null);
  const [managingProduct, setManagingProduct] = useState<MenuProduct | null>(null);
  const [productToDelete, setProductToDelete] = useState<string | null>(null);
  const { toast } = useToast();
  const { venues } = useVenueStore();

  const [recipeComponents, setRecipeComponents] = useState<RecipeComponentWithDetails[]>([]);
  const [availableSupplierProducts, setAvailableSupplierProducts] = useState<SupplierProduct[]>([]);
  const [selectedSupplierProduct, setSelectedSupplierProduct] = useState<string>("");
  const [componentQuantity, setComponentQuantity] = useState<string>("");
  const [recipeCost, setRecipeCost] = useState<number>(0);
  const [profitMargin, setProfitMargin] = useState<number>(0);

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    category: "",
    default_selling_price: "",
    image_url: "",
    is_active: true,
  });

  useEffect(() => {
    loadMenuProducts();
    loadCategories();
  }, []);

  useEffect(() => {
    filterProducts();
  }, [menuProducts, searchTerm, categoryFilter, statusFilter]);

  const loadMenuProducts = async () => {
    try {
      setLoading(true);
      const data = await menuProductService.getMenuProducts();
      setMenuProducts(data);
    } catch (error) {
      console.error("Error loading menu products:", error);
      toast({
        title: "Error",
        description: "Failed to load menu products",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      const cats = await menuProductService.getCategories();
      setCategories(cats);
    } catch (error) {
      console.error("Error loading categories:", error);
    }
  };

  const loadRecipeData = async (productId: string) => {
    try {
      const [components, supplierProducts] = await Promise.all([
        recipeService.getRecipeComponents(productId),
        supplierProductService.getAllSupplierProducts(),
      ]);

      setRecipeComponents(components);
      setAvailableSupplierProducts(supplierProducts as SupplierProduct[]);

      const totalCost = components.reduce((sum, comp) => sum + comp.line_cost, 0);
      setRecipeCost(totalCost);

      const product = menuProducts.find(p => p.id === productId);
      if (product) {
        const margin = product.default_selling_price - totalCost;
        const marginPercent = product.default_selling_price > 0 
          ? (margin / product.default_selling_price) * 100 
          : 0;
        setProfitMargin(marginPercent);
      }
    } catch (error) {
      console.error("Error loading recipe data:", error);
      toast({
        title: "Error",
        description: "Failed to load recipe data",
        variant: "destructive",
      });
    }
  };

  const filterProducts = () => {
    let filtered = [...menuProducts];

    if (searchTerm) {
      filtered = filtered.filter((product) =>
        product.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (categoryFilter !== "all") {
      filtered = filtered.filter((product) => product.category === categoryFilter);
    }

    if (statusFilter !== "all") {
      filtered = filtered.filter((product) =>
        statusFilter === "active" ? product.is_active : !product.is_active
      );
    }

    setFilteredProducts(filtered);
  };

  const handleOpenDialog = (product?: MenuProduct) => {
    if (product) {
      setEditingProduct(product);
      setFormData({
        name: product.name,
        description: product.description || "",
        category: product.category || "",
        default_selling_price: product.default_selling_price.toString(),
        image_url: product.image_url || "",
        is_active: product.is_active,
      });
    } else {
      setEditingProduct(null);
      setFormData({
        name: "",
        description: "",
        category: "",
        default_selling_price: "",
        image_url: "",
        is_active: true,
      });
    }
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setEditingProduct(null);
    setFormData({
      name: "",
      description: "",
      category: "",
      default_selling_price: "",
      image_url: "",
      is_active: true,
    });
  };

  const handleOpenRecipeDialog = async (product: MenuProduct) => {
    setManagingProduct(product);
    await loadRecipeData(product.id);
    setRecipeDialogOpen(true);
  };

  const handleCloseRecipeDialog = () => {
    setRecipeDialogOpen(false);
    setManagingProduct(null);
    setRecipeComponents([]);
    setAvailableSupplierProducts([]);
    setSelectedSupplierProduct("");
    setComponentQuantity("");
    setRecipeCost(0);
    setProfitMargin(0);
  };

  const handleAddRecipeComponent = async () => {
    if (!managingProduct || !selectedSupplierProduct || !componentQuantity) {
      toast({
        title: "Validation Error",
        description: "Please select a product and enter quantity",
        variant: "destructive",
      });
      return;
    }

    try {
      await recipeService.addRecipeComponent({
        menu_product_id: managingProduct.id,
        supplier_product_id: selectedSupplierProduct,
        quantity_used: parseFloat(componentQuantity),
      });

      await loadRecipeData(managingProduct.id);
      setSelectedSupplierProduct("");
      setComponentQuantity("");

      toast({
        title: "Success",
        description: "Recipe component added",
      });
    } catch (error) {
      console.error("Error adding component:", error);
      toast({
        title: "Error",
        description: "Failed to add component",
        variant: "destructive",
      });
    }
  };

  const handleRemoveRecipeComponent = async (supplierProductId: string) => {
    if (!managingProduct) return;

    try {
      await recipeService.removeRecipeComponent(managingProduct.id, supplierProductId);
      await loadRecipeData(managingProduct.id);

      toast({
        title: "Success",
        description: "Component removed from recipe",
      });
    } catch (error) {
      console.error("Error removing component:", error);
      toast({
        title: "Error",
        description: "Failed to remove component",
        variant: "destructive",
      });
    }
  };

  const handleSubmit = async () => {
    try {
      if (!formData.name || !formData.default_selling_price) {
        toast({
          title: "Validation Error",
          description: "Name and price are required",
          variant: "destructive",
        });
        return;
      }

      const productData = {
        name: formData.name,
        description: formData.description || null,
        category: formData.category || null,
        default_selling_price: parseFloat(formData.default_selling_price),
        image_url: formData.image_url || null,
        is_active: formData.is_active,
      };

      if (editingProduct) {
        await menuProductService.updateMenuProduct(editingProduct.id, productData);
        toast({
          title: "Success",
          description: "Menu product updated successfully",
        });
      } else {
        await menuProductService.createMenuProduct(productData);
        toast({
          title: "Success",
          description: "Menu product created successfully",
        });
      }

      handleCloseDialog();
      loadMenuProducts();
      loadCategories();
    } catch (error) {
      console.error("Error saving menu product:", error);
      toast({
        title: "Error",
        description: "Failed to save menu product",
        variant: "destructive",
      });
    }
  };

  const handleDelete = async () => {
    if (!productToDelete) return;

    try {
      await menuProductService.deleteMenuProduct(productToDelete);
      toast({
        title: "Success",
        description: "Menu product deleted successfully",
      });
      setDeleteDialogOpen(false);
      setProductToDelete(null);
      loadMenuProducts();
    } catch (error) {
      console.error("Error deleting menu product:", error);
      toast({
        title: "Error",
        description: "Failed to delete menu product",
        variant: "destructive",
      });
    }
  };

  const handleToggleStatus = async (product: MenuProduct) => {
    try {
      await menuProductService.toggleMenuProductStatus(product.id, !product.is_active);
      toast({
        title: "Success",
        description: `Menu product ${!product.is_active ? "activated" : "deactivated"}`,
      });
      loadMenuProducts();
    } catch (error) {
      console.error("Error toggling status:", error);
      toast({
        title: "Error",
        description: "Failed to update status",
        variant: "destructive",
      });
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <ChefHat className="h-8 w-8" />
              Menu Products
            </h1>
            <p className="text-muted-foreground mt-1">
              Master catalog of all sellable items with recipes and costing
            </p>
          </div>
          <Button onClick={() => handleOpenDialog()}>
            <Plus className="h-4 w-4 mr-2" />
            Add Product
          </Button>
        </div>

        <div className="flex gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search products..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories.map((cat) => (
                <SelectItem key={cat} value={cat}>
                  {cat}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[150px]">
              <SelectValue placeholder="All Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8">
                    Loading...
                  </TableCell>
                </TableRow>
              ) : filteredProducts.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8">
                    No menu products found
                  </TableCell>
                </TableRow>
              ) : (
                filteredProducts.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell className="font-medium">{product.name}</TableCell>
                    <TableCell>
                      {product.category ? (
                        <Badge variant="outline">{product.category}</Badge>
                      ) : (
                        <span className="text-muted-foreground text-sm">-</span>
                      )}
                    </TableCell>
                    <TableCell className="max-w-xs truncate">
                      {product.description || "-"}
                    </TableCell>
                    <TableCell>
                      <CurrencyDisplay amount={product.default_selling_price} />
                    </TableCell>
                    <TableCell>
                      <Switch
                        checked={product.is_active}
                        onCheckedChange={() => handleToggleStatus(product)}
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleOpenRecipeDialog(product)}
                        >
                          <Receipt className="h-4 w-4 mr-1" />
                          Manage
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleOpenDialog(product)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setProductToDelete(product.id);
                            setDeleteDialogOpen(true);
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingProduct ? "Edit Menu Product" : "Add Menu Product"}
            </DialogTitle>
            <DialogDescription>
              {editingProduct
                ? "Update the menu product details"
                : "Create a new menu product in the master catalog"}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="name">Product Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Classic Burger"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="category">Category</Label>
              <Input
                id="category"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                placeholder="e.g., Food, Beverage, Dessert"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                placeholder="Describe the product..."
                rows={3}
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="price">Default Selling Price *</Label>
              <Input
                id="price"
                type="number"
                step="0.01"
                min="0"
                value={formData.default_selling_price}
                onChange={(e) =>
                  setFormData({ ...formData, default_selling_price: e.target.value })
                }
                placeholder="0.00"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="image">Image URL</Label>
              <Input
                id="image"
                value={formData.image_url}
                onChange={(e) =>
                  setFormData({ ...formData, image_url: e.target.value })
                }
                placeholder="https://..."
              />
            </div>

            <div className="flex items-center gap-2">
              <Switch
                id="active"
                checked={formData.is_active}
                onCheckedChange={(checked) =>
                  setFormData({ ...formData, is_active: checked })
                }
              />
              <Label htmlFor="active">Active</Label>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={handleCloseDialog}>
              Cancel
            </Button>
            <Button onClick={handleSubmit}>
              {editingProduct ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={recipeDialogOpen} onOpenChange={setRecipeDialogOpen}>
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl flex items-center gap-2">
              <Receipt className="h-6 w-6" />
              Manage: {managingProduct?.name}
            </DialogTitle>
            <DialogDescription>
              Define the recipe and assign to venue menus
            </DialogDescription>
          </DialogHeader>

          <Tabs defaultValue="recipe" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="recipe">Recipe & Costing</TabsTrigger>
              <TabsTrigger value="assignments">Menu Assignments</TabsTrigger>
            </TabsList>

            <TabsContent value="recipe" className="space-y-4 mt-4">
              <div className="grid grid-cols-3 gap-4">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium flex items-center gap-2">
                      <Receipt className="h-4 w-4" />
                      Recipe Cost
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      <CurrencyDisplay amount={recipeCost} />
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      Total ingredient cost
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium flex items-center gap-2">
                      <TrendingUp className="h-4 w-4" />
                      Selling Price
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      <CurrencyDisplay amount={managingProduct?.default_selling_price || 0} />
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      Menu price
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium flex items-center gap-2">
                      <Percent className="h-4 w-4" />
                      Profit Margin
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className={`text-2xl font-bold ${profitMargin < 20 ? "text-destructive" : profitMargin < 40 ? "text-yellow-600" : "text-green-600"}`}>
                      {profitMargin.toFixed(1)}%
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {profitMargin < 20 ? "Low margin" : profitMargin < 40 ? "Good margin" : "Excellent margin"}
                    </p>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Add Recipe Component</CardTitle>
                  <CardDescription>
                    Select ingredients from supplier catalogs
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex gap-2">
                    <Select value={selectedSupplierProduct} onValueChange={setSelectedSupplierProduct}>
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="Select supplier product" />
                      </SelectTrigger>
                      <SelectContent>
                        {availableSupplierProducts.map((sp) => (
                          <SelectItem key={sp.id} value={sp.id}>
                            {sp.product_name} - {sp.supplier.name} (<CurrencyDisplay amount={sp.cost_price} />{" "}
                            per {sp.unit_of_measure})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="Quantity"
                      value={componentQuantity}
                      onChange={(e) => setComponentQuantity(e.target.value)}
                      className="w-32"
                    />
                    <Button onClick={handleAddRecipeComponent}>
                      <Plus className="h-4 w-4 mr-1" />
                      Add
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Recipe Components</CardTitle>
                </CardHeader>
                <CardContent>
                  {recipeComponents.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <Receipt className="h-12 w-12 mx-auto mb-3 opacity-50" />
                      <p>No recipe components yet</p>
                      <p className="text-sm">Add ingredients from your supplier catalogs</p>
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Ingredient</TableHead>
                          <TableHead>Supplier</TableHead>
                          <TableHead>Quantity</TableHead>
                          <TableHead>Unit Price</TableHead>
                          <TableHead>Line Cost</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {recipeComponents.map((component) => (
                          <TableRow key={component.supplier_product_id}>
                            <TableCell className="font-medium">
                              {component.supplier_product.product_name}
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline">
                                {component.supplier_product.supplier.name}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {component.quantity_used} {component.supplier_product.unit_of_measure}
                            </TableCell>
                            <TableCell>
                              <CurrencyDisplay amount={component.supplier_product.cost_price} />
                            </TableCell>
                            <TableCell className="font-medium">
                              <CurrencyDisplay amount={component.line_cost} />
                            </TableCell>
                            <TableCell className="text-right">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleRemoveRecipeComponent(component.supplier_product_id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="assignments" className="mt-4">
              <Card>
                <CardContent className="pt-6">
                  <div className="text-center py-8 text-muted-foreground">
                    <p className="font-medium">Menu assignments are managed at the venue level</p>
                    <p className="text-sm mt-2">
                      Go to <strong>Admin → Venues</strong>, select a venue, navigate to the <strong>Menus</strong> tab,
                      and assign this product to specific venue menus
                    </p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          <DialogFooter>
            <Button onClick={handleCloseRecipeDialog}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Menu Product</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this menu product? This will also remove all recipe components. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setProductToDelete(null)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
}
