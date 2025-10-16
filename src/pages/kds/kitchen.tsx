import { useEffect } from "react";
import { ChefHat } from "lucide-react";
import { KDSDisplay } from "@/components/kds/KDSDisplay";
import { useOrderStore, useMessageStore } from "@/stores";
import { useApp } from "@/contexts/AppContext";

export default function KitchenKDSPage() {
  const { activeVenue } = useApp();
  const { orders, fetchOrdersByStatus, subscribeToOrders } = useOrderStore();
  const { messages, fetchMessages, subscribeToMessages } = useMessageStore();

  useEffect(() => {
    if (activeVenue) {
      fetchOrdersByStatus(activeVenue.id, "SUBMITTED");
      fetchOrdersByStatus(activeVenue.id, "IN_PROGRESS");
      const unsub = subscribeToOrders(activeVenue.id);
      return () => unsub();
    }
  }, [activeVenue, fetchOrdersByStatus, subscribeToOrders]);

  useEffect(() => {
    if (activeVenue) {
      fetchMessages(activeVenue.id);
      const unsub = subscribeToMessages(activeVenue.id);
      return () => unsub();
    }
  }, [activeVenue, fetchMessages, subscribeToMessages]);

  const kitchenOrders = orders.map(order => ({
    ...order,
    items: order.items.filter(item => item.station === 'KITCHEN')
  })).filter(order => order.items.length > 0);
  const kitchenMessages = messages.filter(m => !!m.station && m.station === 'KITCHEN');

  return (
    <KDSDisplay
      stationName="Kitchen"
      stationIcon={ChefHat}
    />
  );
}
