
import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Clock, CheckCircle2, AlertCircle, type LucideIcon, Loader2 } from "lucide-react";
import { Order, OrderItem, Message, OrderStatus } from "@/types";
import { OrderIssueDialog } from "@/components/pos/OrderIssueDialog";
import { useApp } from "@/contexts/AppContext";
import { orderService } from "@/services/orderService";
import { useToast } from "@/hooks/use-toast";

interface KDSDisplayProps {
  stationName: string;
  stationIcon: LucideIcon;
}

export function KDSDisplay({ stationName, stationIcon: StationIcon }: KDSDisplayProps) {
  const router = useRouter();
  const { activeVenue, currentUser } = useApp();
  const { toast } = useToast();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [mounted, setMounted] = useState(false);
  const [localOrders, setLocalOrders] = useState<Order[]>([]);
  const [selectedOrderForIssue, setSelectedOrderForIssue] = useState<Order | null>(null);
  const [showIssueDialog, setShowIssueDialog] = useState(false);
  const [loading, setLoading] = useState(true);

  const deviceType = currentUser?.kds_config?.device_type || "MONITOR";
  const displayLayout = currentUser?.kds_config?.display_layout || "GRID";
  const gridColumns = currentUser?.kds_config?.columns || 3;
  const showTimer = currentUser?.kds_config?.show_timer !== false;
  const autoAdvance = currentUser?.kds_config?.auto_advance !== false;
  const soundAlerts = currentUser?.kds_config?.sound_alerts !== false;

  const stationColor = stationName === "Kitchen" ? "orange-500" : stationName === "Bar" ? "purple-500" : "blue-500";

  useEffect(() => {
    setMounted(true);
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (activeVenue) {
      loadOrders();
      const unsub = orderService.subscribeToOrders(activeVenue.id, (newOrders) => {
        setLocalOrders(newOrders.filter(o => ["SUBMITTED", "IN_PROGRESS", "READY"].includes(o.status)));
      });
      return () => unsub();
    }
  }, [activeVenue]);

  const loadOrders = async () => {
    if (!activeVenue) return;
    setLoading(true);
    try {
      const fetchedOrders = await orderService.getOrders(activeVenue.id);
      const activeOrders = fetchedOrders.filter(o => ["SUBMITTED", "IN_PROGRESS", "READY"].includes(o.status));
      setLocalOrders(activeOrders);
    } catch (error) {
      console.error("Failed to load orders:", error);
      toast({ title: "Error", description: "Failed to load kitchen orders", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (orderId: string, status: OrderStatus) => {
    try {
      const updatedOrder = await orderService.updateOrderStatus(orderId, status);
      setLocalOrders(prevOrders => 
        prevOrders.map(order => (order.id === orderId ? updatedOrder : order))
      );
      
      if (status === 'READY' && soundAlerts && mounted) {
        // Play sound
      }
      
      if (status === 'READY' && autoAdvance) {
        setTimeout(() => {
          setLocalOrders(prev => prev.filter(order => order.id !== orderId));
        }, 5000);
      }
    } catch (error) {
      console.error(`Failed to update order to ${status}:`, error);
      toast({ title: "Error", description: "Failed to update order status", variant: "destructive" });
    }
  };

  const handleReportIssue = (order: Order) => {
    setSelectedOrderForIssue(order);
setShowIssueDialog(true);
  };

  const formatTime = (date: Date) => date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
  const getOrderAge = (orderDate: string | null) => {
    if (!orderDate) return 0;
    return Math.floor((Date.now() - new Date(orderDate).getTime()) / 60000);
  };

  const getOrderPriority = (minutes: number) => {
    if (minutes > 15) return { color: "bg-red-500", label: "URGENT" };
    if (minutes > 10) return { color: "bg-orange-500", label: "HIGH" };
    return { color: "bg-green-500", label: "NORMAL" };
  };

  if (!activeVenue) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <Card className="w-96"><CardHeader><CardTitle>No Venue Selected</CardTitle></CardHeader><CardContent><p className="text-muted-foreground mb-4">Please select a venue to view orders</p><Button onClick={() => router.push("/")} className="w-full">Go to Home</Button></CardContent></Card>
      </div>
    );
  }

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-slate-900"><Loader2 className="w-12 h-12 animate-spin text-white" /></div>;
  }

  const pendingOrders = localOrders.filter(o => o.status === "SUBMITTED");
  const inProgressOrders = localOrders.filter(o => o.status === "IN_PROGRESS");
  const readyOrders = localOrders.filter(o => o.status === "READY");

  const renderOrderCard = (order: Order, columnType: "pending" | "progress" | "ready") => {
    const age = getOrderAge(order.created_at);
    const priority = getOrderPriority(age);
    const items = order.items || [];
    const hasIssues = (order.issues?.length || 0) > 0;
    const borderColor = hasIssues ? "border-red-500 border-2" : columnType === "pending" ? "border-slate-700" : columnType === "progress" ? "border-yellow-600" : "border-green-600";

    return (
      <Card key={order.id} className={`bg-slate-800 ${borderColor}`}>
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="text-2xl font-bold text-white">{order.table_location?.table_number || "Takeout"}</CardTitle>
              <p className="text-slate-400">{order.guest_count} guests • {order.item_count} items</p>
            </div>
            <div className="text-right space-y-2">
              <Badge className={`${priority.color} text-white`}>{priority.label}</Badge>
              {showTimer && <p className={`text-2xl font-bold ${columnType === "pending" ? `text-${stationColor}` : "text-yellow-400"}`}>{age} min</p>}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {items.map((item) => (
            <div key={item.id} className="flex items-center justify-between p-3 bg-slate-700 rounded">
              <span className="font-medium text-white">{item.product_name}</span>
              <span className={`text-xl font-bold ${columnType === 'ready' ? 'text-green-400' : 'text-yellow-400'}`}>x{item.quantity}</span>
            </div>
          ))}
          {columnType === "ready" ? (
            <div className="text-center py-4 text-green-500 font-semibold text-lg">Waiting for pickup...</div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" onClick={() => handleReportIssue(order)} className={`border-${stationColor} text-${stationColor} hover:bg-${stationColor} hover:text-white`}>
                <AlertCircle className="w-4 h-4 mr-2" />Issue
              </Button>
              <Button onClick={() => handleUpdateStatus(order.id, columnType === "pending" ? "IN_PROGRESS" : "READY")} className={`${columnType === "pending" ? `bg-${stationColor} hover:bg-${stationColor}/80` : "bg-green-600 hover:bg-green-700"} text-white`}>
                {columnType === "pending" ? "Start" : "Ready"}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    );
  };
  
  return (
    <div className="min-h-screen bg-slate-900 text-white">
      <div className="bg-slate-800 border-b border-slate-700">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
             <div className="flex items-center gap-4">
                <StationIcon className={`w-8 h-8 text-${stationColor}`} />
                <div>
                  <h1 className="text-2xl font-bold">{activeVenue.name} - {stationName}</h1>
                  <p className="text-slate-400">Outstanding Orders: {localOrders.length}</p>
                </div>
              </div>
              {showTimer && (
                <div className="flex items-center gap-2 px-6 py-3 bg-slate-700 rounded-lg">
                  <Clock className="w-6 h-6 text-blue-400" />
                  <span className="font-mono text-2xl font-bold">{mounted ? formatTime(currentTime) : "--:--:--"}</span>
                </div>
              )}
          </div>
        </div>
      </div>
      <div className="container mx-auto px-6 py-6">
        {localOrders.length === 0 ? (
          <div className="text-center py-24">
            <CheckCircle2 className="w-24 h-24 mx-auto mb-6 text-green-500 opacity-50" />
            <h2 className="text-3xl font-bold mb-2">All Caught Up!</h2>
            <p className="text-slate-400 text-xl">No pending orders at the moment</p>
          </div>
        ) : (
          <div className={`grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-${gridColumns}`}>
            <div>
              <h2 className="text-xl font-bold mb-4">New Orders <Badge variant="secondary">{pendingOrders.length}</Badge></h2>
              <div className="space-y-4">{pendingOrders.map(order => renderOrderCard(order, "pending"))}</div>
            </div>
            <div>
              <h2 className="text-xl font-bold mb-4">In Progress <Badge variant="secondary">{inProgressOrders.length}</Badge></h2>
              <div className="space-y-4">{inProgressOrders.map(order => renderOrderCard(order, "progress"))}</div>
            </div>
            <div>
              <h2 className="text-xl font-bold mb-4">Ready for Pickup <Badge variant="secondary">{readyOrders.length}</Badge></h2>
              <div className="space-y-4">{readyOrders.map(order => renderOrderCard(order, "ready"))}</div>
            </div>
          </div>
        )}
      </div>
      {selectedOrderForIssue && <OrderIssueDialog order={selectedOrderForIssue} open={showIssueDialog} onClose={() => { setShowIssueDialog(false); setSelectedOrderForIssue(null); }} />}
    </div>
  );
}
