import { useEffect } from "react";
import { Beer } from "lucide-react";
import { KDSDisplay } from "@/components/kds/KDSDisplay";
import { useOrderStore, useMessageStore } from "@/stores";
import { useApp } from "@/contexts/AppContext";

export default function BarKDSPage() {
  const { activeVenue } = useApp();
  const { orders, fetchOrdersByStatus, subscribeToOrders } = useOrderStore();
  const { messages, fetchMessages, subscribeToMessages } = useMessageStore();

  useEffect(() => {
    if (activeVenue) {
      fetchOrdersByStatus(activeVenue.id, "SUBMITTED");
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

  const barOrders = orders.map(order => ({
    ...order,
    items: order.items.filter(item => item.station === 'BAR')
  })).filter(order => order.items.length > 0);

  return (
    <KDSDisplay
      stationName="Bar"
      stationIcon={Beer}
    />
  );
}
