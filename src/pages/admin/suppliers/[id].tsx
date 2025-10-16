import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { AdminLayout } from "@/components/AdminLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Plus, Edit, Trash2, ChevronDown, ChevronUp } from "lucide-react";
import { useVenueStore, useSupplierStore, useUserStore } from "@/stores";
import { Supplier } from "@/types";
import { formatCurrency } from "@/lib/formatters";
import { Textarea } from "@/components/ui/textarea";
import { supplierProductService, SupplierProduct } from "@/services/supplierProductService";
import { useToast } from "@/hooks/use-toast";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

export default function SupplierDetailPage() {
  const router = useRouter();
  const { id } = router.query;
  const { venues, fetchVenues } = useVenueStore();
  const { suppliers, updateSupplier } = useSupplierStore();
  const { currentUser } = useUserStore();
  const { toast } = useToast();
  
  const [supplier, setSupplier] = useState<Supplier | null>(null);
  const [editedSupplier, setEditedSupplier] = useState<Partial<Supplier>>({});
  const [products, setProducts] = useState<SupplierProduct[]>([]);
  const [isProductDialogOpen, setIsProductDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<SupplierProduct | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isPriceListOpen, setIsPriceListOpen] = useState(true);

  const [productFormData, setProductFormData] = useState({
    product_name: "",
    sku: "",
    cost_price: "",
    unit_of_measure: "kg",
  });

  useEffect(() => {
    if (currentUser?.tenant_id) {
      fetchVenues(currentUser.tenant_id);
    }
  }, [fetchVenues, currentUser?.tenant_id]);

  useEffect(() => {
    const foundSupplier = suppliers.find(s => s.id === id);
    if (foundSupplier) {
      setSupplier(foundSupplier);
      setEditedSupplier(foundSupplier);
      loadSupplierProducts(foundSupplier.id);
    }
  }, [id, suppliers]);

  const loadSupplierProducts = async (supplierId: string) => {
    try {
      setIsLoading(true);
      const data = await supplierProductService.getProductsBySupplier(supplierId);
      setProducts(data);
    } catch (error) {
      console.error("Error loading supplier products:", error);
      toast({
        title: "Error",
        description: "Failed to load supplier products",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenProductDialog = (product?: SupplierProduct) => {
    if (product) {
      setEditingProduct(product);
      setProductFormData({
        product_name: product.product_name,
        sku: product.sku || "",
        cost_price: product.cost_price.toString(),
        unit_of_measure: product.unit_of_measure,
      });
    } else {
      setEditingProduct(null);
      setProductFormData({
        product_name: "",
        sku: "",
        cost_price: "",
        unit_of_measure: "kg",
      });
    }
    setIsProductDialogOpen(true);
  };

  const handleSubmitProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!supplier) return;

    if (!productFormData.product_name || !productFormData.cost_price) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields",
        variant: "destructive"
      });
      return;
    }

    try {
      setIsLoading(true);
      
      const productData = {
        supplier_id: supplier.id,
        product_name: productFormData.product_name,
        sku: productFormData.sku || null,
        cost_price: parseFloat(productFormData.cost_price),
        unit_of_measure: productFormData.unit_of_measure,
      };

      if (editingProduct) {
        await supplierProductService.updateSupplierProduct(editingProduct.id, productData);
        toast({
          title: "Success",
          description: "Product updated successfully"
        });
      } else {
        await supplierProductService.createSupplierProduct(productData);
        toast({
          title: "Success",
          description: "Product added to price list"
        });
      }

      await loadSupplierProducts(supplier.id);
      setIsProductDialogOpen(false);
    } catch (error) {
      console.error("Error saving product:", error);
      toast({
        title: "Error",
        description: "Failed to save product. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    if (!confirm("Delete this product from price list? This action cannot be undone.")) {
      return;
    }

    try {
      setIsLoading(true);
      await supplierProductService.deleteSupplierProduct(productId);
      
      toast({
        title: "Success",
        description: "Product deleted from price list"
      });

      if (supplier) {
        await loadSupplierProducts(supplier.id);
      }
    } catch (error) {
      console.error("Error deleting product:", error);
      toast({
        title: "Error",
        description: "Failed to delete product. It may be used in recipes.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    if (supplier && editedSupplier) {
      try {
        await updateSupplier(supplier.id, editedSupplier);
        toast({
          title: "Success",
          description: "Supplier information updated"
        });
      } catch (error) {
        toast({
          title: "Error",
          description: "Failed to update supplier",
          variant: "destructive"
        });
      }
    }
  };

  const handleInputChange = (field: keyof Supplier, value: any) => {
    setEditedSupplier(prev => ({ ...prev, [field]: value }));
  };

  if (!supplier) {
    return <AdminLayout><div className="p-8">Loading...</div></AdminLayout>;
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => router.push("/admin/suppliers")}>
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <div>
              <h1 className="text-3xl font-bold">{supplier.name}</h1>
              <p className="text-muted-foreground">Supplier details and price list management</p>
            </div>
          </div>
          <Button onClick={handleSave}>Save Changes</Button>
        </div>

        <Tabs defaultValue="info" className="space-y-4">
          <TabsList>
            <TabsTrigger value="info">Supplier Info</TabsTrigger>
            <TabsTrigger value="products">
              Price List ({products.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="info" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Contact Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label htmlFor="contact_name">Contact Person</Label>
                    <Input 
                      id="contact_name" 
                      value={editedSupplier.contact_name || ''} 
                      onChange={e => handleInputChange('contact_name', e.target.value)} 
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="email">Email</Label>
                    <Input 
                      id="email" 
                      type="email"
                      value={editedSupplier.email || ''} 
                      onChange={e => handleInputChange('email', e.target.value)} 
                    />
                  </div>
                </div>
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label htmlFor="phone">Phone</Label>
                    <Input 
                      id="phone" 
                      value={editedSupplier.phone || ''} 
                      onChange={e => handleInputChange('phone', e.target.value)} 
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="tax_id">Tax ID / NPWP</Label>
                    <Input 
                      id="tax_id" 
                      value={editedSupplier.tax_id || ''} 
                      onChange={e => handleInputChange('tax_id', e.target.value)} 
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="address">Address</Label>
                  <Textarea 
                    id="address" 
                    value={editedSupplier.address || ''} 
                    onChange={e => handleInputChange('address', e.target.value)} 
                    rows={3}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="payment_terms">Payment Terms</Label>
                  <Input 
                    id="payment_terms" 
                    placeholder="e.g., Net 30, COD, 50% advance"
                    value={editedSupplier.payment_terms || ''} 
                    onChange={e => handleInputChange('payment_terms', e.target.value)} 
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="notes">Notes</Label>
                  <Textarea 
                    id="notes" 
                    value={editedSupplier.notes || ''} 
                    onChange={e => handleInputChange('notes', e.target.value)} 
                    rows={4}
                    placeholder="Additional notes about this supplier..."
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="products" className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Supplier Price List</CardTitle>
                    <p className="text-sm text-muted-foreground mt-1">
                      Manage products and prices from this supplier. These will be used to build recipes and calculate menu costs.
                    </p>
                  </div>
                  <Dialog open={isProductDialogOpen} onOpenChange={setIsProductDialogOpen}>
                    <DialogTrigger asChild>
                      <Button onClick={() => handleOpenProductDialog()} disabled={isLoading}>
                        <Plus className="w-4 h-4 mr-2" />
                        Add Product
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>{editingProduct ? "Edit Product" : "Add Product to Price List"}</DialogTitle>
                      </DialogHeader>
                      <form onSubmit={handleSubmitProduct} className="space-y-4">
                        <div className="space-y-2">
                          <Label htmlFor="product_name">Product Name *</Label>
                          <Input
                            id="product_name"
                            value={productFormData.product_name}
                            onChange={(e) => setProductFormData({ ...productFormData, product_name: e.target.value })}
                            placeholder="e.g., Tomatoes, Chicken Breast, Olive Oil"
                            required
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="sku">SKU / Item Code</Label>
                          <Input
                            id="sku"
                            value={productFormData.sku}
                            onChange={(e) => setProductFormData({ ...productFormData, sku: e.target.value })}
                            placeholder="Optional supplier SKU"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="cost_price">Cost Price (IDR) *</Label>
                            <Input
                              id="cost_price"
                              type="number"
                              step="0.01"
                              value={productFormData.cost_price}
                              onChange={(e) => setProductFormData({ ...productFormData, cost_price: e.target.value })}
                              placeholder="0.00"
                              required
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="unit_of_measure">Unit of Measure *</Label>
                            <Select
                              value={productFormData.unit_of_measure}
                              onValueChange={(value) => setProductFormData({ ...productFormData, unit_of_measure: value })}
                            >
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="kg">Kilogram (kg)</SelectItem>
                                <SelectItem value="g">Gram (g)</SelectItem>
                                <SelectItem value="L">Liter (L)</SelectItem>
                                <SelectItem value="ml">Milliliter (ml)</SelectItem>
                                <SelectItem value="pcs">Pieces (pcs)</SelectItem>
                                <SelectItem value="unit">Unit</SelectItem>
                                <SelectItem value="box">Box</SelectItem>
                                <SelectItem value="case">Case</SelectItem>
                                <SelectItem value="bottle">Bottle</SelectItem>
                                <SelectItem value="can">Can</SelectItem>
                                <SelectItem value="bag">Bag</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                        <div className="flex justify-end gap-2">
                          <Button 
                            type="button" 
                            variant="outline" 
                            onClick={() => setIsProductDialogOpen(false)}
                            disabled={isLoading}
                          >
                            Cancel
                          </Button>
                          <Button type="submit" disabled={isLoading}>
                            {isLoading ? "Saving..." : editingProduct ? "Update Product" : "Add Product"}
                          </Button>
                        </div>
                      </form>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardHeader>
              <CardContent>
                <Collapsible open={isPriceListOpen} onOpenChange={setIsPriceListOpen}>
                  <CollapsibleTrigger asChild>
                    <Button variant="ghost" className="w-full justify-between mb-4">
                      <span className="font-semibold">
                        {isPriceListOpen ? "Hide" : "Show"} Price List ({products.length} items)
                      </span>
                      {isPriceListOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </Button>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    {isLoading ? (
                      <div className="text-center py-8 text-muted-foreground">Loading products...</div>
                    ) : products.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        No products in price list. Click "Add Product" to get started.
                      </div>
                    ) : (
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Product Name</TableHead>
                            <TableHead>SKU</TableHead>
                            <TableHead>Cost Price</TableHead>
                            <TableHead>Unit</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {products.map((product) => (
                            <TableRow key={product.id}>
                              <TableCell className="font-medium">{product.product_name}</TableCell>
                              <TableCell className="text-muted-foreground">{product.sku || "-"}</TableCell>
                              <TableCell>{formatCurrency(product.cost_price)}</TableCell>
                              <TableCell>{product.unit_of_measure}</TableCell>
                              <TableCell className="text-right">
                                <div className="flex items-center justify-end gap-2">
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleOpenProductDialog(product)}
                                    disabled={isLoading}
                                  >
                                    <Edit className="w-4 h-4" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => handleDeleteProduct(product.id)}
                                    disabled={isLoading}
                                  >
                                    <Trash2 className="w-4 h-4 text-destructive" />
                                  </Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    )}
                  </CollapsibleContent>
                </Collapsible>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
}
