import { AdminLayout } from "@/components/AdminLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ShoppingCart, Send, Clock, CheckCircle, XCircle, Plus, Calendar, TrendingUp, Loader2 } from "lucide-react";
import { PurchaseOrderCard } from "@/components/suppliers/PurchaseOrderCard";
import { StockAlertCard } from "@/components/suppliers/StockAlertCard";
import { getPOStatusConfig } from "@/lib/permissions";
import { PURCHASE_ORDER_STATUSES } from "@/types";
import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { purchaseOrderService } from "@/services/purchaseOrderService";
import type { StockAlert } from "@/services/purchaseOrderService";
import { supplierService } from "@/services/supplierService";
import { useToast } from "@/hooks/use-toast";
import type { Supplier, PurchaseOrderStatus, PurchaseOrder } from "@/types";
import { useApp } from "@/contexts/AppContext";
import { formatCurrency } from "@/lib/formatters";

// Type guard to ensure a string is a valid PurchaseOrderStatus
function isPurchaseOrderStatus(value: any): value is PurchaseOrderStatus {
    return (PURCHASE_ORDER_STATUSES as readonly string[]).includes(value);
}

export default function PurchaseOrdersPage() {
    const { toast } = useToast();
    const { activeVenue } = useApp();
    const router = useRouter();
    const { pathname, query } = router;
    const [orders, setOrders] = useState<PurchaseOrder[]>([]);
    const [stockAlerts, setStockAlerts] = useState<StockAlert[]>([]);
    const [suppliers, setSuppliers] = useState<Supplier[]>([]);
    const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
    const [loading, setLoading] = useState(true);

    const [filters, setFilters] = useState<{ status: PurchaseOrderStatus | "ALL", supplier: string }>({
        status: (query.status as PurchaseOrderStatus | "ALL") || "ALL",
        supplier: (query.supplier as string) || "ALL",
    });

    useEffect(() => {
        if(activeVenue) {
          loadData(activeVenue.id);
        }
    }, [activeVenue]);

    useEffect(() => {
        if(activeVenue) {
            refetch();
        }
    }, [filters, activeVenue]);

    const loadData = async (venueId: string) => {
        try {
            setLoading(true);
            const [suppliersData, alertsData] = await Promise.all([
                supplierService.getSuppliersByVenue(venueId),
                purchaseOrderService.getStockAlerts(venueId)
            ]);
            setSuppliers(suppliersData);
            setStockAlerts(alertsData);
            await refetch();
        } catch (error) {
            console.error("Failed to load page data:", error);
            toast({ title: "Error", description: "Failed to load page data", variant: "destructive" });
        } finally {
            setLoading(false);
        }
    };

    const refetch = async () => {
        if (!activeVenue) return;
        setLoading(true);
        try {
            const status = filters.status === 'ALL' ? undefined : filters.status;
            const ordersData = await purchaseOrderService.getPurchaseOrders({
                venueId: activeVenue.id,
                supplierId: filters.supplier === "ALL" ? undefined : filters.supplier,
                status: status,
            });
            setOrders(ordersData);
        } catch (error) {
            console.error("Failed to refetch purchase orders:", error);
            toast({ title: "Error", description: "Failed to reload purchase orders.", variant: "destructive" });
        } finally {
            setLoading(false);
        }
    };
    
    const handleFilterChange = (filter: "status" | "supplier", value: string) => {
        if (filter === 'status') {
            setFilters(prev => ({ ...prev, status: value as PurchaseOrderStatus | "ALL" }));
        } else {
            setFilters(prev => ({ ...prev, supplier: value }));
        }
    };

    const formatDate = (dateString: string) => new Date(dateString).toLocaleDateString("id-ID", { year: "numeric", month: "short", day: "numeric" });
    const getStatusBadge = (status: PurchaseOrderStatus) => {
        const config = getPOStatusConfig(status);
        const iconMap: Record<string, any> = { Clock, Send, CheckCircle, XCircle };
        const Icon = iconMap[config.icon];
        return (
            <Badge variant={config.variant as "outline" | "secondary" | "destructive" | "default"} className={config.className}>
                <Icon className="w-3 h-3 mr-1" />
                {config.label}
            </Badge>
        );
    };

    const draftOrders = orders.filter((o): o is typeof o & { status: "DRAFT" } => o.status === "DRAFT");
    
    const activeStatuses: PurchaseOrderStatus[] = ["SUBMITTED", "CONFIRMED"];
    const activeOrders = orders.filter((o): o is typeof o & { status: "SUBMITTED" | "CONFIRMED" } => 
        activeStatuses.includes(o.status as PurchaseOrderStatus)
    );

    const completedStatuses: PurchaseOrderStatus[] = ["RECEIVED", "CANCELLED"];
    const completedOrders = orders.filter((o): o is typeof o & { status: "RECEIVED" | "CANCELLED" } =>
        completedStatuses.includes(o.status as PurchaseOrderStatus)
    );

    return (
        <AdminLayout>
            <div className="p-4 md:p-8 space-y-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold">Purchase Orders</h1>
                        <p className="text-muted-foreground">Manage supplier orders and track inventory replenishment.</p>
                    </div>
                    <Button onClick={() => router.push('/admin/purchase-orders/create')}>
                        <Plus className="w-4 h-4 mr-2" />
                        Create PO
                    </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="md:col-span-2">
                        <StockAlertCard 
                            alerts={stockAlerts}
                            onQuickOrder={(alert) => router.push(`/admin/purchase-orders/create?supplier_id=${alert.supplier_id}&product_id=${alert.product_id}`)}
                        />
                    </div>
                    <div className="space-y-4">
                         <div>
                            <Label>Filter by Status</Label>
                            <Select value={filters.status} onValueChange={(value) => handleFilterChange("status", value)}>
                                <SelectTrigger>
                                    <SelectValue placeholder="All Statuses" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="ALL">All Statuses</SelectItem>
                                    {PURCHASE_ORDER_STATUSES.map(status => (
                                        <SelectItem key={status} value={status}>{status}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div>
                            <Label>Filter by Supplier</Label>
                            <Select value={filters.supplier} onValueChange={(value) => handleFilterChange("supplier", value)}>
                                <SelectTrigger>
                                    <SelectValue placeholder="All Suppliers" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="ALL">All Suppliers</SelectItem>
                                    {suppliers.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </div>

                <Tabs defaultValue="draft" className="space-y-4">
                    <TabsList>
                        <TabsTrigger value="draft">Draft <Badge variant="secondary" className="ml-2">{draftOrders.length}</Badge></TabsTrigger>
                        <TabsTrigger value="active">Active <Badge variant="secondary" className="ml-2">{activeOrders.length}</Badge></TabsTrigger>
                        <TabsTrigger value="completed">Completed <Badge variant="secondary" className="ml-2">{completedOrders.length}</Badge></TabsTrigger>
                    </TabsList>

                    {loading ? <div className="flex justify-center items-center p-20"><Loader2 className="w-8 h-8 animate-spin" /></div> :
                    (
                        <>
                        <TabsContent value="draft">
                            <Card>
                                <CardHeader><CardTitle>Draft Orders</CardTitle><CardDescription>Review and send these orders to suppliers.</CardDescription></CardHeader>
                                <CardContent>
                                    {draftOrders.length === 0 ? <div className="text-center py-12 text-muted-foreground"><ShoppingCart className="w-12 h-12 mx-auto mb-4 opacity-30" /><p>No draft orders</p></div> : (
                                        <Table>
                                            <TableHeader><TableRow><TableHead>PO #</TableHead><TableHead>Supplier</TableHead><TableHead>Items</TableHead><TableHead>Created</TableHead><TableHead className="text-right">Total</TableHead><TableHead></TableHead></TableRow></TableHeader>
                                            <TableBody>
                                                {draftOrders.map(order => (
                                                    <TableRow key={order.id} onClick={() => router.push(`/admin/purchase-orders/${order.id}`)} className="cursor-pointer">
                                                        <TableCell className="font-mono">{order.order_number}</TableCell>
                                                        <TableCell>{order.supplier?.name || "Unknown"}</TableCell>
                                                        <TableCell><Badge variant="outline">{order.purchase_order_items.length} items</Badge></TableCell>
                                                        <TableCell>{formatDate(order.created_at)}</TableCell>
                                                        <TableCell className="text-right font-semibold">{formatCurrency(order.total || 0)}</TableCell>
                                                        <TableCell><Button size="sm" variant="outline">View</Button></TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    )}
                                </CardContent>
                            </Card>
                        </TabsContent>

                        <TabsContent value="active">
                             <Card>
                                <CardHeader><CardTitle>Active Orders</CardTitle><CardDescription>Orders sent or confirmed by suppliers.</CardDescription></CardHeader>
                                <CardContent>
                                     <Table>
                                        <TableHeader><TableRow><TableHead>PO #</TableHead><TableHead>Supplier</TableHead><TableHead>Status</TableHead><TableHead>Expected</TableHead><TableHead>Items</TableHead><TableHead className="text-right">Total</TableHead><TableHead></TableHead></TableRow></TableHeader>
                                         <TableBody>
                                            {activeOrders.map(order => (
                                                <TableRow key={order.id} onClick={() => router.push(`/admin/purchase-orders/${order.id}`)} className="cursor-pointer">
                                                    <TableCell className="font-mono">{order.order_number}</TableCell>
                                                    <TableCell>{order.supplier?.name || "Unknown"}</TableCell>
                                                    <TableCell>{getStatusBadge(order.status as PurchaseOrderStatus)}</TableCell>
                                                    <TableCell>{order.expected_delivery ? formatDate(order.expected_delivery) : "TBD"}</TableCell>
                                                    <TableCell><Badge variant="outline">{order.purchase_order_items.length} items</Badge></TableCell>
                                                    <TableCell className="text-right font-semibold">{formatCurrency(order.total || 0)}</TableCell>
                                                    <TableCell><Button size="sm" variant="outline">View</Button></TableCell>
                                                </TableRow>
                                            ))}
                                         </TableBody>
                                     </Table>
                                </CardContent>
                             </Card>
                        </TabsContent>

                        <TabsContent value="completed">
                             <Card>
                                <CardHeader><CardTitle>Completed Orders</CardTitle><CardDescription>Received and cancelled orders.</CardDescription></CardHeader>
                                <CardContent>
                                    <Table>
                                        <TableHeader><TableRow><TableHead>PO #</TableHead><TableHead>Supplier</TableHead><TableHead>Status</TableHead><TableHead>Date</TableHead><TableHead className="text-right">Total</TableHead></TableRow></TableHeader>
                                        <TableBody>
                                            {completedOrders.map(order => (
                                                <TableRow key={order.id} onClick={() => router.push(`/admin/purchase-orders/${order.id}`)} className="cursor-pointer">
                                                    <TableCell className="font-mono">{order.order_number}</TableCell>
                                                    <TableCell>{order.supplier?.name || "Unknown"}</TableCell>
                                                    <TableCell>{getStatusBadge(order.status as PurchaseOrderStatus)}</TableCell>
                                                    <TableCell>{formatDate(order.updated_at || order.created_at)}</TableCell>
                                                    <TableCell className="text-right font-semibold">{formatCurrency(order.total || 0)}</TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </CardContent>
                             </Card>
                        </TabsContent>
                        </>
                    )}
                </Tabs>
            </div>
        </AdminLayout>
    );
}
