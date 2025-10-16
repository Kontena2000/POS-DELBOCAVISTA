import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { AdminLayout } from "@/components/AdminLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Package, Plus, Search, Edit, Trash2, TrendingDown, AlertTriangle } from "lucide-react";
import Link from "next/link";
import { useVenueStore } from "@/stores";
import { useInventoryStore, InventoryItemWithProduct } from "@/stores/inventoryStore";
import { useToast } from "@/hooks/use-toast";
import { useApp } from "@/contexts/AppContext";
import { useUserStore } from "@/stores/userStore";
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
import { inventoryService } from "@/services/inventoryService";
import type { InventoryItem, MenuProduct } from "@/types";
import { supplierProductService } from "@/services/supplierProductService";

export default function InventoryPage() {
  const router = useRouter();
  const { activeVenue } = useApp();
  const { inventoryItems, fetchInventoryItems, createInventoryItem } = useInventoryStore();
  const { toast } = useToast();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  
  const [supplierProducts, setSupplierProducts] = useState<Awaited<ReturnType<typeof supplierProductService.getAllSupplierProducts>>>([]);

  // Form state for new item
  const [newItem, setNewItem] = useState<{
    supplier_product_id: string;
    quantity_on_hand: string;
  }>({
    supplier_product_id: "",
    quantity_on_hand: "0",
  });

  useEffect(() => {
    if (activeVenue) {
      fetchInventoryItems(activeVenue.id);
      supplierProductService.getAllSupplierProducts().then(setSupplierProducts);
    }
  }, [fetchInventoryItems, activeVenue]);

  const filteredItems = inventoryItems.filter((item) => {
    const product = item.product;
    if (!product) return false;
    const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "all" || product.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const lowStockItems = filteredItems.filter(item => {
      const stock = item.quantity_on_hand || 0;
      // Simplified low stock logic: assuming low stock is less than 10 for now.
      // The previous logic using recipe.total_cost was incorrect.
      return stock > 0 && stock <= 10;
  });
  
  const categories = Array.from(new Set(inventoryItems.map(item => item.product?.category).filter(Boolean)));

  const getStockStatus = (item: InventoryItemWithProduct) => {
    if (!item.product) return { label: "N/A", variant: "outline" as const, icon: Package };
    const stock = item.quantity_on_hand || 0;
    // Simplified: threshold is hardcoded to 10 for now
    const threshold = 10;
    if (stock === 0) return { label: "Out of Stock", variant: "destructive" as const, icon: AlertTriangle };
    if (stock < threshold) return { label: "Low Stock", variant: "secondary" as const, icon: TrendingDown };
    return { label: "In Stock", variant: "default" as const, icon: Package };
  };

  const handleCreateItem = async () => {
    if (!newItem.supplier_product_id || !activeVenue) {
      toast({ title: "Validation Error", description: "Please select a product.", variant: "destructive" });
      return;
    }

    try {
      await createInventoryItem({
        venue_id: activeVenue.id,
        supplier_product_id: newItem.supplier_product_id,
        quantity_on_hand: parseFloat(newItem.quantity_on_hand) || 0,
      });

      toast({ title: "Success", description: "Inventory item created successfully." });
      setNewItem({ supplier_product_id: "", quantity_on_hand: "0" });
      setIsAddDialogOpen(false);
      fetchInventoryItems(activeVenue.id);
    } catch (error) {
      console.error("Error creating item:", error);
      toast({ title: "Error", description: "Failed to create item.", variant: "destructive" });
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Inventory Management</h1>
            <p className="text-muted-foreground mt-1">
              Manage menu items, stock levels, and track adjustments
            </p>
          </div>
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="w-4 h-4" />
                Add Item to Inventory
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Add New Item to Inventory</DialogTitle>
                <DialogDescription>Track a new supplier product in this venue's inventory.</DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="item-product">Supplier Product *</Label>
                  <Select value={newItem.supplier_product_id} onValueChange={(value) => setNewItem({ ...newItem, supplier_product_id: value })}>
                    <SelectTrigger id="item-product">
                      <SelectValue placeholder="Select a product from suppliers" />
                    </SelectTrigger>
                    <SelectContent>
                      {supplierProducts.map((p) => (
                        <SelectItem key={p.id} value={p.id}>{p.product_name} ({p.supplier.name})</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="item-stock">Initial Quantity on Hand</Label>
                  <Input 
                    id="item-stock" 
                    type="number"
                    placeholder="0"
                    value={newItem.quantity_on_hand}
                    onChange={(e) => setNewItem({ ...newItem, quantity_on_hand: e.target.value })}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>Cancel</Button>
                <Button onClick={handleCreateItem}>Add Item</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Total Items Tracked</CardDescription>
              <CardTitle className="text-3xl">{filteredItems.length}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Low Stock Items</CardDescription>
              <CardTitle className="text-3xl text-orange-600">{lowStockItems.length}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Categories</CardDescription>
              <CardTitle className="text-3xl">{categories.length}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Venue</CardDescription>
              <CardTitle className="text-xl">{activeVenue?.name || "N/A"}</CardTitle>
            </CardHeader>
          </Card>
        </div>

        {/* Main Content */}
        <Tabs defaultValue="items" className="w-full">
          <TabsList>
            <TabsTrigger value="items">Menu Items</TabsTrigger>
            <TabsTrigger value="adjustments">Stock Adjustments</TabsTrigger>
          </TabsList>

          <TabsContent value="items" className="space-y-4">
            {/* Filters */}
            <Card>
              <CardContent className="pt-6">
                <div className="flex gap-4">
                  <div className="flex-1 relative">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search items by name or SKU..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                  <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                    <SelectTrigger className="w-[200px]">
                      <SelectValue placeholder="All Categories" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Categories</SelectItem>
                      {categories.map((cat) => (
                        <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            {/* Items Table */}
            <Card>
              <CardContent className="pt-6">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product Name</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Quantity on Hand</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead><span className="sr-only">Actions</span></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredItems.map((item) => {
                      if (!item.product) return null;
                      const status = getStockStatus(item);
                      const StatusIcon = status.icon;
                      return (
                        <TableRow key={item.id}>
                          <TableCell className="font-medium">
                            <Link href={`/admin/inventory/${item.product.id}`} className="hover:underline">
                              {item.product.name}
                            </Link>
                          </TableCell>
                          <TableCell>{item.product.category}</TableCell>
                          <TableCell>
                            <span className={status.variant === 'destructive' ? "text-red-500 font-bold" : ""}>
                                {item.quantity_on_hand} units
                            </span>
                          </TableCell>
                          <TableCell>
                            <Badge variant={status.variant} className="gap-1">
                              <StatusIcon className="w-3 h-3" />
                              {status.label}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex gap-2 justify-end">
                              <Link href={`/admin/inventory/${item.product.id}`}>
                                <Button variant="ghost" size="sm">
                                  <Edit className="w-4 h-4" />
                                </Button>
                              </Link>
                              <Button variant="ghost" size="sm" disabled>
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="adjustments" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Recent Stock Adjustments</CardTitle>
                <CardDescription>Track all stock movements and adjustments</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Item</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead className="text-right">Quantity</TableHead>
                      <TableHead>Reason</TableHead>
                      <TableHead>User</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {/* Hiding mock data until adjustments are integrated with store */}
                    {/* {stockAdjustments.map((adj) => {
                      const item = products.find(i => i.id === adj.item_id);
                      return (
                        <TableRow key={adj.id}>
                          <TableCell className="text-sm">
                            {new Date(adj.created_at).toLocaleDateString("id-ID")}
                          </TableCell>
                          <TableCell className="font-medium">{item?.name}</TableCell>
                          <TableCell>
                            <Badge variant={adj.type === "IN" ? "default" : "secondary"}>
                              {adj.type}
                            </Badge>
                          </TableCell>
                          <TableCell className={`text-right font-semibold ${adj.quantity > 0 ? "text-green-600" : "text-red-600"}`}>
                            {adj.quantity > 0 ? "+" : ""}{adj.quantity}
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">{adj.reason}</TableCell>
                          <TableCell className="text-sm">{adj.created_by}</TableCell>
                        </TableRow>
                      );
                    })} */}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
}
