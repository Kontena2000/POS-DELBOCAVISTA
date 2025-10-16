import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/router";
import dynamic from "next/dynamic";
import { useUserStore, useMessageStore, useOrderStore, useVenueStore, useInventoryStore, useSupplierStore } from "@/stores";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Clock, ShoppingCart, LogOut, Package, Plus, Receipt, ChefHat } from "lucide-react";
import { OrderTypeSelector } from "@/components/pos/OrderTypeSelector";
import { ClientVenueSelector } from "@/components/ClientVenueSelector";
import { OrderPanel } from "@/components/pos/OrderPanel";
import { MenuPanel } from "@/components/pos/MenuPanel";
import { ProcessingPanel } from "@/components/pos/ProcessingPanel";
import { BillsPanel } from "@/components/pos/BillsPanel";
import { PaymentDialog } from "@/components/pos/PaymentDialog";
import { OrderIssueDialog } from "@/components/pos/OrderIssueDialog";
import { MessageCenter } from "@/components/MessageCenter";
import { MenuSelector } from "@/components/pos/MenuSelector";
import { Bill, PaymentMethod, Order, OrderItem, User, Venue, Client, OrderType, FloorPlanTable, OrderStatus } from "@/types";
import { usePOSState } from "@/hooks/usePOSState";
import { TimeDisplay } from "@/components/shared/TimeDisplay";
import { posAuthService } from "@/services/posAuthService";
import { venueService } from "@/services/venueService";
import { menuService, type Menu } from "@/services/menuService";
import { authService } from "@/services/authService";
import { userService } from "@/services/userService";
import { useToast } from "@/hooks/use-toast";
import { useApp } from "@/contexts/AppContext";
import { GuestCountReminder } from "@/components/pos/GuestCountReminder";
import { ThemeSwitch } from "@/components/ThemeSwitch";

const TableSelector = dynamic(
  () => import("@/components/pos/TableSelector").then((mod) => ({ default: mod.TableSelector })),
  { ssr: false }
);

interface TableLocation {
  x: number;
  y: number;
  table_number: string;
}

interface ClientWithVenues {
  client: Client;
  venues: Venue[];
}

export default function POSPage() {
  const router = useRouter();
  const { currentUser, setCurrentUser } = useUserStore();
  const timesheets = useUserStore((state) => state.timesheets);
  const { createMessage, markAsRead } = useMessageStore();
  
  // CRITICAL FIX: Use explicit selectors for all order store values to ensure reactivity
  const currentOrder = useOrderStore((state) => state.currentOrder);
  const orders = useOrderStore((state) => state.orders);
  const processingOrders = useOrderStore((state) => state.processingOrders);
  const fetchOrders = useOrderStore((state) => state.fetchOrders);
  const fetchOrdersByStatus = useOrderStore((state) => state.fetchOrdersByStatus);
  const subscribeToOrders = useOrderStore((state) => state.subscribeToOrders);
  
  const { toast } = useToast();
  const { activeVenue, setActiveVenue } = useApp();
  const { clients, venues, fetchClients, fetchVenues, subscribeToVenues, setActiveVenue: setVenueInStore } = useVenueStore();
  const { fetchUsers, fetchCurrentUser, subscribeToTimesheets, currentUser: storeCurrentUser } = useUserStore();
  const { fetchInventoryItems, subscribeToInventory } = useInventoryStore();
  const { fetchSuppliers } = useSupplierStore();
  
  const [currentTime, setCurrentTime] = useState(new Date());
  const [activeTimesheet, setActiveTimesheet] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const [bills, setBills] = useState<Bill[]>([]);
  const [authChecking, setAuthChecking] = useState(true);
  const [showVenueSelector, setShowVenueSelector] = useState(false);
  const [availableVenues, setAvailableVenues] = useState<Venue[]>([]);
  const [clientsWithVenues, setClientsWithVenues] = useState<ClientWithVenues[]>([]);

  const [showMenuSelector, setShowMenuSelector] = useState(false);
  const [availableMenus, setAvailableMenus] = useState<Menu[]>([]);
  const [selectedMenu, setSelectedMenu] = useState<Menu | null>(null);

  const [showOrderTypeSelector, setShowOrderTypeSelector] = useState(false);
  const [showTableSelector, setShowTableSelector] = useState(false);
  const [selectedBill, setSelectedBill] = useState<Bill | null>(null);
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);
  const [selectedOrderForIssue, setSelectedOrderForIssue] = useState<any>(null);
  const [showIssueDialog, setShowIssueDialog] = useState(false);
  const [showGuestCountReminder, setShowGuestCountReminder] = useState(false);
  
  // Add local state to track order and force re-render
  const [localOrderId, setLocalOrderId] = useState<string | null>(null);
  const [forceRender, setForceRender] = useState(0);
  
  // Use ref instead of state to avoid recreating subscription
  const shouldCloseDialogsRef = useRef(false);
  
  const {
    selectedCategory,
    activeTab,
    setSelectedCategory,
    setActiveTab,
    startNewOrder,
    addItemToCurrentOrder,
    updateItemQuantityInCurrentOrder,
    removeItemFromCurrentOrder,
    cancelCurrentOrder,
    submitCurrentOrder,
  } = usePOSState();

  // Subscribe to order store changes and close dialogs when order appears
  useEffect(() => {
    const unsubscribe = useOrderStore.subscribe((state) => {
      console.log("🔔 Store subscription triggered - currentOrder:", state.currentOrder?.id);
      setLocalOrderId(state.currentOrder?.id || null);
      setForceRender(prev => prev + 1); // Force component re-render
      
      // CRITICAL: Check ref value and use setTimeout to ensure dialog closing happens after React render cycle
      if (shouldCloseDialogsRef.current && state.currentOrder) {
        console.log("✅ Order rendered in subscription, scheduling dialog close");
        // Push to next event loop tick to ensure React has finished rendering
        setTimeout(() => {
          console.log("🚪 Closing dialogs now (after render cycle)");
          setShowGuestCountReminder(false);
          setShowTableSelector(false);
          setShowOrderTypeSelector(false);
          shouldCloseDialogsRef.current = false;
        }, 0);
      }
    });
    
    return () => unsubscribe();
  }, []); // Empty deps - subscription never recreated

  // Track currentOrder changes and update local state to force re-render
  useEffect(() => {
    console.log("🔍 POS currentOrder changed:", currentOrder ? `${currentOrder.id} - ${currentOrder.items.length} items` : "null");
    setLocalOrderId(currentOrder?.id || null);
  }, [currentOrder]);

  useEffect(() => {
    setMounted(true);
    const checkSession = async () => {
      setAuthChecking(true);
      try {
        const globalSession = await authService.getCurrentSession();
        
        if (globalSession) {
          const user = await userService.getCurrentUser();
          if (user) {
            setCurrentUser(user);
            console.log("👤 POS: Current user loaded:", user.name, user.id);
            
            if (user.default_venue_id) {
              const venue = await venueService.getVenue(user.default_venue_id);
              if (venue) {
                console.log("🏢 POS: Default venue loaded:", venue.name, venue.id);
                setActiveVenue(venue); // AppContext
                setVenueInStore(venue); // VenueStore
                setAuthChecking(false);
                return;
              }
            }
            
            const processVenuesForSelection = async (venues: Venue[]) => {
              setAvailableVenues(venues);
              const clientIds = [...new Set(venues.map(v => v.client_id))];
              const allClients = await venueService.getClients();
              const relevantClients = allClients.filter(c => clientIds.includes(c.id));

              const groupedData = relevantClients.map(client => ({
                client,
                venues: venues.filter(venue => venue.client_id === client.id)
              })).filter(group => group.venues.length > 0);

              setClientsWithVenues(groupedData);
              setShowVenueSelector(true);
              setAuthChecking(false);
            };

            if (user.role === "TENANT_ADMIN") {
              const allVenues = await venueService.getVenues(user.tenant_id);
              if (allVenues.length > 0) {
                await processVenuesForSelection(allVenues);
                return;
              }
            }
            
            if (user.assigned_venues && user.assigned_venues.length > 0) {
              const userVenues = await venueService.getVenuesByIds(user.assigned_venues);
              if (userVenues.length > 0) {
                await processVenuesForSelection(userVenues);
                return;
              }
            }
            
            alert("You don't have access to any venues. Please contact your administrator.");
            router.push("/dashboard");
            return;
          }
        }
        
        const posUser = await posAuthService.getCurrentPOSUser();
        if (!posUser) {
          router.push("/login");
          return;
        }
        setCurrentUser(posUser);

        const venueId = posAuthService.getSelectedVenue();
        if (!venueId) {
          router.push("/login");
          return;
        }
        
        const venue = await venueService.getVenue(venueId);
        if (venue) {
          console.log("🏢 POS: POS session venue loaded:", venue.name, venue.id);
          setActiveVenue(venue); // AppContext
          setVenueInStore(venue); // VenueStore
        } else {
          posAuthService.clearSelectedVenue();
          router.push("/login");
        }
      } catch (error) {
        console.error("Session check failed:", error);
        posAuthService.clearPOSSession();
        router.push("/login");
      } finally {
        setAuthChecking(false);
      }
    };
    checkSession();
  }, [router, setCurrentUser]);

  useEffect(() => {
    const checkMenuSelection = async () => {
      if (!activeVenue) return;

      try {
        const activeMenus = await menuService.getActiveMenusByVenue(activeVenue.id);
        console.log("📋 POS: Found active menus:", activeMenus.length);

        if (activeMenus.length === 0) {
          console.warn("⚠️ POS: No active menus found for venue");
          setSelectedMenu(null);
          return;
        }

        if (activeMenus.length === 1) {
          console.log("✅ POS: Single menu auto-selected:", activeMenus[0].name);
          setSelectedMenu(activeMenus[0]);
          posAuthService.setSelectedMenu(activeMenus[0].id);
          return;
        }

        const storedMenuId = posAuthService.getSelectedMenu();
        if (storedMenuId) {
          const storedMenu = activeMenus.find(m => m.id === storedMenuId);
          if (storedMenu) {
            console.log("✅ POS: Restored menu selection:", storedMenu.name);
            setSelectedMenu(storedMenu);
            return;
          }
        }

        console.log("🔄 POS: Multiple menus available, showing selector");
        setAvailableMenus(activeMenus);
        setShowMenuSelector(true);
      } catch (error) {
        console.error("Error checking menu selection:", error);
      }
    };

    checkMenuSelection();
  }, [activeVenue]);


  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (currentUser && activeVenue) {
      const userTimesheet = timesheets.find(
        (ts) => ts.user_id === currentUser.id && 
                ts.venue_id === activeVenue.id && 
                ts.status === "PENDING" &&
                !ts.clock_out
      );
      if (userTimesheet) {
        setActiveTimesheet(userTimesheet.id);
      }
    }
  }, [currentUser, activeVenue, timesheets]);

  // Fetch processing orders when venue changes
  useEffect(() => {
    if (activeVenue) {
      console.log("🔄 Fetching processing orders for venue:", activeVenue.id);
      // Fetch orders with SUBMITTED, IN_PROGRESS, and READY status
      fetchOrdersByStatus(activeVenue.id, "SUBMITTED");
      fetchOrdersByStatus(activeVenue.id, "IN_PROGRESS");
      fetchOrdersByStatus(activeVenue.id, "READY");
      
      // Poll for updates every 10 seconds
      const interval = setInterval(() => {
        fetchOrdersByStatus(activeVenue.id, "SUBMITTED");
        fetchOrdersByStatus(activeVenue.id, "IN_PROGRESS");
        fetchOrdersByStatus(activeVenue.id, "READY");
      }, 10000);
      
      return () => clearInterval(interval);
    }
  }, [activeVenue, fetchOrdersByStatus]);

  const handleStartNewOrder = async (orderType: OrderType, table?: FloorPlanTable, guestCount?: number) => {
      if (!activeVenue || !currentUser) {
        console.error("❌ Cannot start order: missing venue or user");
        toast({
          title: "Error",
          description: "Cannot create order. Please refresh the page.",
          variant: "destructive"
        });
        return;
      }
      
      console.log("🎯 Starting new order:", { orderType, table: table?.label, guestCount });
      
      const tableLocation = table ? { x: table.x, y: table.y, table_number: table.label } : undefined;
      
      try {
        // Set flag BEFORE calling startNewOrder
        console.log("🚩 Setting shouldCloseDialogsRef to true");
        shouldCloseDialogsRef.current = true;
        
        // Call startNewOrder with venue and user IDs
        await startNewOrder(orderType, activeVenue.id, currentUser.id, tableLocation, guestCount);
        
        // CRITICAL FIX: Verify the order was actually created in the store
        const state = useOrderStore.getState();
        const verifyOrder = state.currentOrder;
        
        console.log("🔍 Post-creation verification - currentOrder in store:", verifyOrder?.id);
        
        if (!verifyOrder) {
          console.error("❌ CRITICAL: Order not found in store after creation!");
          shouldCloseDialogsRef.current = false; // Reset flag on error
          toast({
            title: "Error",
            description: "Failed to create order. Please try again.",
            variant: "destructive"
          });
        } else {
          console.log("✅ Order verified in store, subscription will close dialogs");
          toast({
            title: "Order Created",
            description: `New ${orderType.toLowerCase()} order started`,
          });
        }
      } catch (error) {
        console.error("❌ Error creating order:", error);
        shouldCloseDialogsRef.current = false; // Reset flag on error
        toast({
          title: "Error",
          description: error instanceof Error ? error.message : "Failed to create order. Please try again.",
          variant: "destructive"
        });
      }
  };

  const handleOrderTypeSelected = (orderType: "DINE_IN" | "TAKEOUT") => {
    if (orderType === "TAKEOUT") {
      handleStartNewOrder("TAKEOUT", undefined, 1);
    } else {
      setShowOrderTypeSelector(false);
      setShowTableSelector(true);
    }
  };

  if (authChecking || !currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Loading Session...</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground mb-4">Verifying your POS session, please wait.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (showVenueSelector && !activeVenue) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4">
        <Card className="w-full max-w-2xl">
          <CardHeader>
            <CardTitle>Select Venue</CardTitle>
            <p className="text-sm text-muted-foreground">
              Choose which venue you want to access the POS for
            </p>
          </CardHeader>
          <CardContent>
            <ClientVenueSelector
              clientsWithVenues={clientsWithVenues}
              onSelect={(venueId) => {
                const selectedVenue = availableVenues.find(v => v.id === venueId);
                if (selectedVenue) {
                  console.log("🏢 POS: User selected venue:", selectedVenue.name, selectedVenue.id);
                  setActiveVenue(selectedVenue); // AppContext
                  setVenueInStore(selectedVenue); // VenueStore
                  setShowVenueSelector(false);
                  posAuthService.setSelectedVenue(venueId);
                }
              }}
            />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (showMenuSelector && availableMenus.length > 1) {
    return (
      <MenuSelector
        menus={availableMenus}
        onSelect={(menuId) => {
          const menu = availableMenus.find(m => m.id === menuId);
          if (menu) {
            setSelectedMenu(menu);
            posAuthService.setSelectedMenu(menuId);
            setShowMenuSelector(false);
            console.log("✅ POS: User selected menu:", menu.name);
          }
        }}
        onCancel={() => {
          posAuthService.clearSelectedVenue();
          posAuthService.clearSelectedMenu();
          setActiveVenue(null);
          setShowMenuSelector(false);
        }}
      />
    );
  }

  if (!activeVenue) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>No Venue Selected</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground mb-4">Unable to determine which venue to access.</p>
            <Button onClick={() => router.push("/dashboard")}>Return to Dashboard</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (showOrderTypeSelector) {
    return (
      <OrderTypeSelector
        onSelectType={handleOrderTypeSelected}
        onCancel={() => setShowOrderTypeSelector(false)}
      />
    );
  }

  if (showTableSelector && mounted) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 py-4 px-2">
        <TableSelector
          floorPlan={activeVenue?.floor_plan || null}
          orders={orders.filter(
            (o) => o.status !== "PAID" && o.status !== "CANCELLED"
          )}
          onTableSelect={(tableId, tableLabel, guestCount) => {
              const tableElement = activeVenue?.floor_plan?.elements.find(e => e.id === tableId && e.type === 'table') as FloorPlanTable | undefined;
              if (tableElement) {
                handleStartNewOrder("DINE_IN", tableElement, guestCount);
              }
            }
          }
          onSkipTableSelection={() => {
            handleStartNewOrder("DINE_IN", undefined, 1);
          }}
        />
      </div>
    );
  }

  const handleClockOut = () => {
    posAuthService.clearPOSSession();
    router.push("/login");
  };

  const handleCancelOrder = () => {
    if (confirm("Cancel this order?")) {
      cancelCurrentOrder();
    }
  };

  const handleSubmitOrder = async () => {
    if (!currentOrder || currentOrder.items.length === 0) {
      toast({
        title: "Cannot Submit",
        description: "Order is empty. Please add items first.",
        variant: "destructive"
      });
      return;
    }

    try {
      console.log("📤 Submitting order from POS page...");
      const success = await submitCurrentOrder();
      
      if (success) {
        toast({
          title: "Order Submitted",
          description: "Order has been sent to the kitchen!",
        });
        
        // Immediately refresh processing orders to show the new order
        if (activeVenue) {
          console.log("🔄 Refreshing processing orders after submission...");
          await fetchOrdersByStatus(activeVenue.id, "SUBMITTED");
          await fetchOrdersByStatus(activeVenue.id, "IN_PROGRESS");
          await fetchOrdersByStatus(activeVenue.id, "READY");
        }
        
        // Switch to processing tab to see the order
        setActiveTab("processing");
      }
    } catch (error) {
      console.error("❌ Error submitting order:", error);
      toast({
        title: "Submission Failed",
        description: error instanceof Error ? error.message : "Failed to submit order. Please try again.",
        variant: "destructive"
      });
    }
  };

  const handlePayBill = (bill: Bill) => {
    setSelectedBill(bill);
    setShowPaymentDialog(true);
  };

  const handlePaymentComplete = (billId: string, method: PaymentMethod, amount: number) => {
    console.log(`Payment processed: ${billId}, ${method}, ${amount}`);
    alert(`Payment processed successfully!`);
    setShowPaymentDialog(false);
    setSelectedBill(null);
  };

  const handleReportIssue = (order: any) => {
    setSelectedOrderForIssue(order);
    setShowIssueDialog(true);
  };

  const readyOrdersAsBills: Bill[] = processingOrders
    .filter(order => order.status === "READY" && order.created_by === currentUser.id)
    .map(order => ({
      id: `bill-${order.id}`,
      venue_id: order.venue_id,
      table_number: order.table_location?.table_number || "Takeout",
      orders: [order],
      subtotal: order.subtotal,
      tax: order.tax,
      service_charge: order.service_charge,
      total: order.total,
      outstanding_amount: order.total,
      status: "OPEN" as const,
      created_at: order.created_at,
      payments: [],
    }));

  const outstandingBills = [
    ...bills.filter(b => b.venue_id === activeVenue.id && b.status !== "PAID"),
    ...readyOrdersAsBills,
  ];

  const myProcessingOrders = processingOrders.filter(
    o => o.created_by === currentUser.id && o.status !== "READY"
  );

  const processingOrderItems = myProcessingOrders.reduce((acc, order) => {
    acc[order.id] = order.items;
    return acc;
  }, {} as { [orderId: string]: OrderItem[] });

  console.log("🖥️ POS Render - currentOrder:", currentOrder ? `${currentOrder.id} exists with ${currentOrder.items.length} items` : "null", "localOrderId:", localOrderId, "activeTab:", activeTab);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 pb-20">
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-10">
        <div className="px-4 py-3">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h1 className="text-lg font-bold">{activeVenue.name}</h1>
              <p className="text-xs text-muted-foreground">POS Terminal</p>
            </div>
            <div className="flex items-center gap-2">
              {currentUser && activeVenue && (
                <MessageCenter
                  currentUser={currentUser}
                  venueId={activeVenue.id}
                />
              )}
              <div className="text-right">
                <p className="text-sm font-medium">{currentUser.name}</p>
                <Badge variant={activeTimesheet ? "default" : "secondary"} className="text-xs">
                  {activeTimesheet ? "On Duty" : "Off Duty"}
                </Badge>
              </div>
              
              <ThemeSwitch />
              
              <Button variant="ghost" size="icon" onClick={handleClockOut}>
                <LogOut className="w-5 h-5" />
              </Button>
              
            </div>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 rounded-lg">
              <Clock className="w-4 h-4 text-blue-600" />
              <span className="font-mono text-sm font-semibold">
                {mounted && <TimeDisplay date={currentTime.toISOString()} format="time" />}
              </span>
            </div>
            {selectedMenu && (
              <div className="flex items-center gap-2 px-3 py-1.5 bg-blue-50 dark:bg-blue-950 rounded-lg border border-blue-200 dark:border-blue-800">
                <ChefHat className="w-4 h-4 text-blue-600" />
                <span className="text-sm font-medium text-blue-900 dark:text-blue-100">
                  {selectedMenu.name}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="px-2 py-3">
        {activeTab === "orders" && (
          <div className="space-y-3">
            {currentOrder ? (
              <div key={`order-${currentOrder.id}-${forceRender}`}>
                <MenuPanel
                  venueId={activeVenue.id}
                  selectedCategory={selectedCategory}
                  onCategoryChange={setSelectedCategory}
                  onItemSelect={(product) => addItemToCurrentOrder(product, 1)}
                  selectedMenuId={selectedMenu?.id}
                />

                <OrderPanel
                  order={currentOrder}
                  items={currentOrder.items}
                  onUpdateQuantity={(itemId, change) => {
                    const item = currentOrder.items.find(i => i.id === itemId);
                    if (item) {
                      updateItemQuantityInCurrentOrder(item.product_id, item.quantity + change);
                    }
                  }}
                  onRemoveItem={(itemId) => {
                    const item = currentOrder.items.find(i => i.id === itemId);
                    if (item) {
                      removeItemFromCurrentOrder(item.product_id);
                    }
                  }}
                  onCancel={cancelCurrentOrder}
                  onSubmit={submitCurrentOrder}
                />
              </div>
            ) : (
              <div className="fixed inset-0 flex items-center justify-center" style={{ top: '80px', bottom: '80px' }}>
                <div className="flex flex-col items-center gap-6">
                  <Button
                    onClick={() => setShowOrderTypeSelector(true)}
                    size="lg"
                    className="h-32 w-32 rounded-full shadow-2xl hover:scale-105 transition-transform"
                  >
                    <Plus className="w-16 h-16" />
                  </Button>
                  <div className="text-center">
                    <p className="text-lg font-semibold mb-1">Start New Order</p>
                    <p className="text-sm text-muted-foreground">Tap the button above</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === "processing" && (
          <ProcessingPanel
            orders={myProcessingOrders}
            orderItems={processingOrderItems}
            onReportIssue={handleReportIssue}
          />
        )}

        {activeTab === "bills" && (
          <BillsPanel
            bills={outstandingBills}
            onPayBill={handlePayBill}
          />
        )}
      </div>


      <div className="fixed bottom-0 left-0 right-0 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 z-10">
        <div className="flex items-center justify-around py-2">
          <Button
            variant={activeTab === "orders" ? "default" : "ghost"}
            className="flex-col h-16 gap-1 flex-1"
            onClick={() => setActiveTab("orders")}
          >
            <ShoppingCart className="w-5 h-5" />
            <span className="text-xs">Orders</span>
          </Button>
          <Button
            variant={activeTab === "processing" ? "default" : "ghost"}
            className="flex-col h-16 gap-1 flex-1 relative"
            onClick={() => setActiveTab("processing")}
          >
            <Package className="w-5 h-5" />
            <span className="text-xs">Processing</span>
            {myProcessingOrders.length > 0 && (
              <Badge className="absolute top-1 right-6 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs">
                {myProcessingOrders.length}
              </Badge>
            )}
          </Button>
          <Button
            variant={activeTab === "bills" ? "default" : "ghost"}
            className="flex-col h-16 gap-1 flex-1 relative"
            onClick={() => setActiveTab("bills")}
          >
            <Receipt className="w-5 h-5" />
            <span className="text-xs">Bills</span>
            {outstandingBills.length > 0 && (
              <Badge className="absolute top-1 right-6 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs">
                {outstandingBills.length}
              </Badge>
            )}
          </Button>
        </div>
      </div>

      {selectedBill && (
        <PaymentDialog
          bill={selectedBill}
          open={showPaymentDialog}
          onClose={() => {
            setShowPaymentDialog(false);
            setSelectedBill(null);
          }}
          onPaymentComplete={handlePaymentComplete}
        />
      )}

      {selectedOrderForIssue && (
        <OrderIssueDialog
          order={selectedOrderForIssue}
          open={showIssueDialog}
          onClose={() => {
            setShowIssueDialog(false);
            setSelectedOrderForIssue(null);
          }}
        />
      )}
    </div>
  );
}
