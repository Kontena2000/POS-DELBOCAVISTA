import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/router";
import { AdminLayout } from "@/components/AdminLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Trash2, Save, X, Package, ShoppingCart, BarChart, Utensils, Loader2, ArrowLeft, AlertCircle, Image, RefreshCw, Sparkles, PlusCircle, TrendingUp } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { menuService, type MenuProductWithRecipe } from "@/services/menuService";
import { recipeService, type RecipeComponentInsert } from "@/services/recipeService";
import { supplierProductService, type SupplierProductWithSupplier } from "@/services/supplierProductService";
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay";
import type { MenuProduct, RecipeComponent, Category } from "@/types";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { CategoryDialog } from "@/components/CategoryDialog";
import { categoryService } from "@/services/categoryService";
import { useApp } from "@/contexts/AppContext";
import { formatCurrency } from "@/lib/formatters";

type RecipeIngredient = RecipeComponent & { 
    id: string;
    supplier_name?: string;
    name?: string;
    unit?: string;
    cost?: number;
};

export default function MenuProductDetailPage() {
    const router = useRouter();
    const { id } = router.query;
    const { toast } = useToast();
    const { activeVenue } = useApp();
    
    const [product, setProduct] = useState<MenuProductWithRecipe | null>(null);
    const [ingredients, setIngredients] = useState<RecipeIngredient[]>([]);
    const [allSupplierProducts, setAllSupplierProducts] = useState<SupplierProductWithSupplier[]>([]);
    
    const [categories, setCategories] = useState<Category[]>([]);
    const [loadingCategories, setLoadingCategories] = useState(true);
    const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);

    const [productImage, setProductImage] = useState<string>("");
    const [isGeneratingImage, setIsGeneratingImage] = useState(false);
    
    const [loading, setLoading] = useState(false);
    const [loadingProduct, setLoadingProduct] = useState(true);
    const [loadingSuppliers, setLoadingSuppliers] = useState(true);

    const [hasChanges, setHasChanges] = useState(false);

    useEffect(() => {
        if (id && typeof id === "string") {
            loadProduct(id);
            loadSupplierProducts();
            loadCategories();
        }
    }, [id]);

    const loadProduct = async (productId: string) => {
        try {
            setLoadingProduct(true);
            const productData = await menuService.getMenuProduct(productId);
            
            if (!productData) {
                toast({ title: "Product Not Found", variant: "destructive" });
                router.push("/admin/menu-products");
                return;
            }

            setProduct(productData);
            
            const recipeIngredients = (productData.recipe_components || []).map((rc, index) => ({
                id: `existing-${rc.supplier_product_id}-${index}`,
                menu_product_id: productData.id,
                supplier_product_id: rc.supplier_product_id,
                quantity_used: rc.quantity_used,
                name: rc.supplier_product?.product_name,
                supplier_name: rc.supplier_product?.supplier_id, // This needs fixing
                unit: rc.supplier_product?.unit_of_measure,
                cost: (rc.quantity_used || 0) * (rc.supplier_product?.cost_price || 0),
            }));

            setIngredients(recipeIngredients);
            setProductImage(productData.image_url || "");
            setHasChanges(false);
        } catch (error) {
            console.error("Failed to load product:", error);
            toast({ title: "Error", description: "Failed to load product details", variant: "destructive" });
        } finally {
            setLoadingProduct(false);
        }
    };

    const loadSupplierProducts = async () => {
        try {
            setLoadingSuppliers(true);
            const data = await supplierProductService.getAllSupplierProducts();
            setAllSupplierProducts(data);
        } catch (error) {
            console.error("Failed to load supplier products:", error);
        } finally {
            setLoadingSuppliers(false);
        }
    }

    const loadCategories = async () => {
        if (!activeVenue) return;
        try {
            setLoadingCategories(true);
            const data = await categoryService.getCategories(activeVenue.tenant_id);
            setCategories(data);
        } catch (error) {
            console.error("Failed to load categories:", error);
        } finally {
            setLoadingCategories(false);
        }
    };

    const totalCost = useMemo(() => {
        return ingredients.reduce((total, ing) => {
            const sp = allSupplierProducts.find(p => p.id === ing.supplier_product_id);
            const cost = sp ? (ing.quantity_used || 0) * (sp.cost_price || 0) : 0;
            return total + cost;
        }, 0);
    }, [ingredients, allSupplierProducts]);

    const margin = useMemo(() => {
        if (!product || !product.default_selling_price || product.default_selling_price === 0) return 0;
        return ((product.default_selling_price - totalCost) / product.default_selling_price) * 100;
    }, [product, totalCost]);

    const handleIngredientChange = (ingredientId: string, field: keyof RecipeIngredient, value: any) => {
        setIngredients(prev =>
            prev.map(ing => {
                if (ing.id !== ingredientId) return ing;
                
                const updatedIng = { ...ing, [field]: value };

                if (field === 'supplier_product_id') {
                    const sp = allSupplierProducts.find(p => p.id === value);
                    if (sp) {
                        updatedIng.name = sp.product_name;
                        updatedIng.supplier_name = sp.supplier.name;
                        updatedIng.unit = sp.unit_of_measure;
                    }
                }
                
                const sp = allSupplierProducts.find(p => p.id === updatedIng.supplier_product_id);
                updatedIng.cost = sp ? (updatedIng.quantity_used || 0) * (sp.cost_price || 0) : 0;
                
                return updatedIng;
            })
        );
        setHasChanges(true);
    };

    const handleAddIngredient = () => {
        setIngredients(prev => [
            ...prev,
            {
                id: `new-${Date.now()}`,
                menu_product_id: id as string,
                supplier_product_id: "",
                quantity_used: 1,
            }
        ]);
        setHasChanges(true);
    };

    const handleRemoveIngredient = (ingredientId: string) => {
        setIngredients(prev => prev.filter(ing => ing.id !== ingredientId));
        setHasChanges(true);
    };
    
    const handleSellingPriceChange = (price: number) => {
        if (!product) return;
        setProduct({ ...product, default_selling_price: price });
        setHasChanges(true);
    }
    
    const handleSave = async () => {
        if (!product || !id || typeof id !== 'string' || !hasChanges || loading) return;
        
        setLoading(true);
        try {
            // Update product details
            await menuService.updateMenuProduct(id, {
                name: product.name,
                description: product.description,
                category: product.category,
                default_selling_price: product.default_selling_price,
                image_url: productImage,
                is_active: product.is_active,
            });

            // Update recipe components
            const recipeComponentsToSave: RecipeComponentInsert[] = ingredients
                .filter(ing => ing.supplier_product_id && ing.quantity_used > 0)
                .map(ing => ({
                    menu_product_id: id,
                    supplier_product_id: ing.supplier_product_id,
                    quantity_used: ing.quantity_used,
                }));

            await recipeService.bulkUpdateRecipe(id, recipeComponentsToSave);

            toast({ title: "Success", description: "Product and recipe saved successfully." });
            setHasChanges(false);
            if (typeof id === "string") {
              loadProduct(id); // Reload to get fresh data
            }
        } catch (error) {
            console.error("Save failed:", error);
            toast({ title: "Error", description: "Failed to save product.", variant: "destructive" });
        } finally {
            setLoading(false);
        }
    };
    
    const handleCreateCategory = async (category: { name: string; color: string, description?: string }) => {
      if (!activeVenue) return;
      try {
        const newCategory = await categoryService.createCategory({ ...category, tenant_id: activeVenue.tenant_id });
        setCategories(prev => [...prev, newCategory]);
        if(product) {
            setProduct({ ...product, category: newCategory.name });
            setHasChanges(true);
        }
        setCategoryDialogOpen(false);
        toast({ title: "Success", description: "New category created." });
      } catch (error) {
        toast({ title: "Error", description: "Failed to create category.", variant: "destructive" });
      }
    };

    const handleGenerateImage = async () => {
        // Placeholder for AI image generation
        setIsGeneratingImage(true);
        setTimeout(() => {
            const randomImageId = Math.floor(Math.random() * 1000);
            setProductImage(`https://picsum.photos/seed/${randomImageId}/1280/720`);
            setHasChanges(true);
            setIsGeneratingImage(false);
            toast({ title: "Image Generated", description: "A new placeholder image has been generated." });
        }, 2000);
    };
    
    const getSuggestedPrice = () => {
        if (totalCost === 0) return 0;
        const costMultiplier = 3; // For a ~66.7% margin
        return Math.ceil((totalCost * costMultiplier) / 1000) * 1000;
    };


    if (loadingProduct) {
        return <AdminLayout><div className="flex justify-center items-center h-64"><Loader2 className="w-8 h-8 animate-spin" /></div></AdminLayout>;
    }

    if (!product) {
        return <AdminLayout><div className="text-center p-8">Product not found.</div></AdminLayout>;
    }

    return (
        <AdminLayout>
            <div className="p-4 md:p-8 space-y-6">
                <div className="flex items-center justify-between">
                    <div>
                        <Button variant="outline" size="sm" onClick={() => router.back()} className="mb-2">
                            <ArrowLeft className="w-4 h-4 mr-2" /> Back
                        </Button>
                        <h1 className="text-3xl font-bold">{product.name}</h1>
                        <p className="text-muted-foreground">Build recipes, track costs, and set prices.</p>
                    </div>
                    <Button onClick={handleSave} disabled={!hasChanges || loading}>
                        {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                        Save Changes
                    </Button>
                </div>
                
                {margin > 0 && margin < 65 && (
                    <Alert variant="destructive">
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>
                            Warning: Your margin is {margin.toFixed(1)}%. Consider a selling price of at least {formatCurrency(getSuggestedPrice())}.
                        </AlertDescription>
                    </Alert>
                )}

                <Tabs defaultValue="recipe">
                    <TabsList>
                        <TabsTrigger value="recipe"><Utensils className="w-4 h-4 mr-2" />Recipe & Costing</TabsTrigger>
                        <TabsTrigger value="details"><Package className="w-4 h-4 mr-2" />Product Details</TabsTrigger>
                        <TabsTrigger value="history"><BarChart className="w-4 h-4 mr-2" />Sales History</TabsTrigger>
                    </TabsList>
                    <TabsContent value="recipe" className="pt-6">
                        <div className="grid md:grid-cols-3 gap-6">
                            <Card className="md:col-span-2">
                                <CardHeader>
                                    <div className="flex items-start justify-between">
                                        <div>
                                            <CardTitle>Recipe Ingredients</CardTitle>
                                            <CardDescription>Select ingredients from your suppliers.</CardDescription>
                                        </div>
                                        <Button variant="outline" size="sm" onClick={handleAddIngredient}>
                                            <PlusCircle className="w-4 h-4 mr-2" />
                                            Add Ingredient
                                        </Button>
                                    </div>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-4">
                                        {ingredients.length === 0 ? (
                                            <div className="text-center py-12 text-muted-foreground">
                                                <p>No ingredients yet. Add one to start building your recipe.</p>
                                            </div>
                                        ) : ingredients.map((ing, index) => (
                                            <Card key={ing.id} className="p-4 bg-muted/20">
                                                <div className="flex items-start gap-4">
                                                    <div className="flex-1 space-y-4">
                                                         <Select 
                                                            value={ing.supplier_product_id} 
                                                            onValueChange={(val) => handleIngredientChange(ing.id, "supplier_product_id", val)}
                                                            disabled={loadingSuppliers}
                                                        >
                                                            <SelectTrigger>
                                                                <SelectValue placeholder={loadingSuppliers ? "Loading..." : "Choose ingredient..."} />
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                {allSupplierProducts.map(sp => (
                                                                    <SelectItem key={sp.id} value={sp.id}>
                                                                        {sp.product_name} ({sp.supplier.name}) - {formatCurrency(sp.cost_price)}/{sp.unit_of_measure}
                                                                    </SelectItem>
                                                                ))}
                                                            </SelectContent>
                                                        </Select>
                                                        <div className="grid grid-cols-2 gap-4">
                                                            <Input 
                                                                type="number"
                                                                placeholder="Quantity"
                                                                value={ing.quantity_used}
                                                                onChange={(e) => handleIngredientChange(ing.id, 'quantity_used', parseFloat(e.target.value) || 0)}
                                                                />
                                                            <div className="flex items-center justify-end font-semibold text-green-600">
                                                                {formatCurrency(ing.cost || 0)}
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <Button variant="ghost" size="icon" onClick={() => handleRemoveIngredient(ing.id)}><Trash2 className="w-4 h-4 text-red-500" /></Button>
                                                </div>
                                            </Card>
                                        ))}
                                    </div>
                                </CardContent>
                            </Card>
                            <div className="space-y-6">
                                <Card>
                                    <CardHeader><CardTitle>Cost Analysis</CardTitle></CardHeader>
                                    <CardContent className="space-y-4">
                                        <div>
                                            <Label className="text-sm text-muted-foreground">Total Ingredient Cost</Label>
                                            <div className="text-2xl font-bold">{formatCurrency(totalCost)}</div>
                                        </div>
                                        <div className="border-t pt-4">
                                            <Label>Selling Price</Label>
                                            <Input type="number" value={product.default_selling_price || ""} onChange={e => handleSellingPriceChange(parseFloat(e.target.value) || 0)} className="text-lg font-semibold" />
                                        </div>
                                        <div className="border-t pt-4">
                                            <div className="flex justify-between items-center mb-2">
                                                <span className="text-sm font-medium">Gross Margin</span>
                                                <Badge variant={margin >= 65 ? "default" : "destructive"}>{margin.toFixed(1)}%</Badge>
                                            </div>
                                            <div className="text-3xl font-bold text-green-600">{formatCurrency(product.default_selling_price - totalCost)}</div>
                                        </div>
                                    </CardContent>
                                </Card>
                            </div>
                        </div>
                    </TabsContent>
                    <TabsContent value="details" className="pt-6">
                        <div className="grid md:grid-cols-2 gap-6">
                            <Card>
                                <CardHeader><CardTitle>Product Details</CardTitle></CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="space-y-2">
                                        <Label>Product Name</Label>
                                        <Input value={product.name} onChange={(e) => { setProduct({ ...product, name: e.target.value }); setHasChanges(true); }} />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Category</Label>
                                        <div className="flex gap-2">
                                            <Select value={product.category || ""} onValueChange={(value) => { setProduct({ ...product, category: value }); setHasChanges(true); }}>
                                                <SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger>
                                                <SelectContent>
                                                    {categories.map(cat => <SelectItem key={cat.id} value={cat.name}>{cat.name}</SelectItem>)}
                                                </SelectContent>
                                            </Select>
                                            <Button type="button" variant="outline" size="icon" onClick={() => setCategoryDialogOpen(true)}><Plus className="w-4 h-4" /></Button>
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Description</Label>
                                        <Textarea value={product.description || ""} onChange={(e) => { setProduct({ ...product, description: e.target.value }); setHasChanges(true); }} />
                                    </div>
                                     <div className="flex items-center space-x-2">
                                        <Switch
                                            id="is-active"
                                            checked={product.is_active}
                                            onCheckedChange={(checked) => { setProduct({ ...product, is_active: checked }); setHasChanges(true); }}
                                        />
                                        <Label htmlFor="is-active">Active on POS</Label>
                                    </div>
                                </CardContent>
                            </Card>
                            <Card>
                                <CardHeader><CardTitle>Product Image</CardTitle></CardHeader>
                                <CardContent className="space-y-4">
                                    {productImage ? <img src={productImage} alt={product.name} className="rounded-lg aspect-video object-cover" /> : <div className="aspect-video bg-muted rounded-lg flex items-center justify-center"><Image className="w-12 h-12 text-muted-foreground" /></div>}
                                    <Button onClick={handleGenerateImage} disabled={isGeneratingImage} className="w-full">
                                        {isGeneratingImage ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Sparkles className="w-4 h-4 mr-2" />}
                                        {productImage ? 'Regenerate AI Image' : 'Generate AI Image'}
                                    </Button>
                                </CardContent>
                            </Card>
                        </div>
                    </TabsContent>
                    <TabsContent value="history" className="pt-6">
                        <Card>
                            <CardHeader><CardTitle>Sales History</CardTitle><CardDescription>Coming soon...</CardDescription></CardHeader>
                            <CardContent><div className="text-center py-12 text-muted-foreground">Sales data will be displayed here.</div></CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>
                
                <CategoryDialog open={categoryDialogOpen} onOpenChange={setCategoryDialogOpen} onSave={handleCreateCategory} />
            </div>
        </AdminLayout>
    );
}
