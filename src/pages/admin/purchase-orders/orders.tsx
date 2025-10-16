import { useState, useEffect, useMemo } from "react";
import { AdminLayout } from "@/components/AdminLayout";
import { useApp } from "@/contexts/AppContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Plus, ShoppingCart, AlertTriangle, Send, FileText } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { supplierService } from "@/services/supplierService";
import { purchaseOrderService } from "@/services/purchaseOrderService";
import { useToast } from "@/hooks/use-toast";
import type { Supplier, PurchaseOrder, PendingOrderItem } from "@/types";
import { formatCurrency } from "@/lib/formatters";

export default function LegacyPurchaseOrdersPage() {
  const { activeClient, activeVenue } = useApp();
  const { toast } = useToast();
  const [pendingOrders, setPendingOrders] = useState<PendingOrderItem[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [selectedSupplier, setSelectedSupplier] = useState<string>("all");
  const [showManualOrderDialog, setShowManualOrderDialog] = useState(false);
  const [showCreatePODialog, setShowCreatePODialog] = useState(false);
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (activeVenue) {
        loadData();
    }
  }, [activeVenue]);

  const loadData = async () => {
    if (!activeVenue) return;
    try {
      setLoading(true);
      const [suppliersData, poData] = await Promise.all([
        supplierService.getSuppliersByVenue(activeVenue.id),
        purchaseOrderService.getPurchaseOrders({ venueId: activeVenue.id }),
      ]);
      setSuppliers(suppliersData);
      setPurchaseOrders(poData);
      // NOTE: Pending orders logic is complex and will be implemented later.
      setPendingOrders([]);
    } catch (error) {
      console.error("Failed to load purchase order data:", error);
      toast({ title: "Error", description: "Failed to load purchase order data", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const filteredOrders = useMemo(() => {
    let filtered: PendingOrderItem[] = pendingOrders || [];
    if (selectedSupplier !== "all") {
      filtered = filtered.filter(order => order.supplier_id === selectedSupplier);
    }
    return filtered;
  }, [pendingOrders, selectedSupplier]);

  const ordersBySupplier = useMemo(() => {
    const grouped: Record<string, typeof filteredOrders> = {};
    filteredOrders.forEach(order => {
      if (!grouped[order.supplier_id]) grouped[order.supplier_id] = [];
      grouped[order.supplier_id].push(order);
    });
    return grouped;
  }, [filteredOrders]);

  const supplierTotals = useMemo(() => {
    const totals: Record<string, { items: number; total: number; thresholdTriggered: number }> = {};
    Object.entries(ordersBySupplier).forEach(([supplierId, items]) => {
      totals[supplierId] = {
        items: items.length,
        total: items.reduce((sum, item) => sum + item.estimated_total, 0),
        thresholdTriggered: items.filter(item => item.threshold_triggered).length,
      };
    });
    return totals;
  }, [ordersBySupplier]);

  const handleSelectItem = (itemId: string) => {
    setSelectedItems(prev => prev.includes(itemId) ? prev.filter(id => id !== itemId) : [...prev, itemId]);
  };

  const handleSelectAllForSupplier = (supplierId: string) => {
    const supplierItems = ordersBySupplier[supplierId]?.map(item => item.id) || [];
    const allSelected = supplierItems.every(id => selectedItems.includes(id));
    if (allSelected) {
      setSelectedItems(prev => prev.filter(id => !supplierItems.includes(id)));
    } else {
      setSelectedItems(prev => [...new Set([...prev, ...supplierItems])]);
    }
  };

  const handleCreatePurchaseOrder = (supplierId: string) => {
    setSelectedSupplier(supplierId);
    const supplierItems = ordersBySupplier[supplierId]?.map(item => item.id) || [];
    setSelectedItems(supplierItems);
    setShowCreatePODialog(true);
  };

  if (!activeClient || !activeVenue) {
    return <AdminLayout><p>Please select a client and venue.</p></AdminLayout>;
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Purchase Orders (Legacy)</h1>
            <p className="text-muted-foreground mt-2">Track ingredient consumption and manage supplier orders</p>
          </div>
          <Button variant="outline" onClick={() => setShowManualOrderDialog(true)}><Plus className="mr-2 h-4 w-4" />Manual Order</Button>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {/* Summary Cards */}
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Pending Orders by Supplier</CardTitle>
                <CardDescription>Automatically accumulated from sales. Create purchase orders when ready.</CardDescription>
              </div>
              <Select value={selectedSupplier} onValueChange={setSelectedSupplier}>
                <SelectTrigger className="w-[200px]"><SelectValue placeholder="All Suppliers" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Suppliers</SelectItem>
                  {suppliers.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
          <CardContent>
            {Object.keys(ordersBySupplier).length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <ShoppingCart className="mx-auto h-12 w-12 mb-4 opacity-50" />
                <p>No pending orders yet</p>
              </div>
            ) : (
              <div className="space-y-6">
                {Object.entries(ordersBySupplier).map(([supplierId, items]) => {
                  const supplier = suppliers.find(s => s.id === supplierId);
                  const totals = supplierTotals[supplierId];
                  const allSelected = items.every(item => selectedItems.includes(item.id));
                  return (
                    <div key={supplierId} className="border rounded-lg p-4">
                      {/* Supplier Header */}
                      <div className="flex items-center justify-between mb-4">
                         {/* content */}
                      </div>
                      {/* Items Table */}
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Dialogs */}
      <Dialog open={showManualOrderDialog} onOpenChange={setShowManualOrderDialog}>
          {/* content */}
      </Dialog>
      <Dialog open={showCreatePODialog} onOpenChange={setShowCreatePODialog}>
          {/* content */}
      </Dialog>
    </AdminLayout>
  );
}
