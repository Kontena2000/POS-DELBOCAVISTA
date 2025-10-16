import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, Minus, Trash2, ShoppingCart, Package } from "lucide-react";
import { Order, OrderItem } from "@/types";
import { GuestCountReminder } from "./GuestCountReminder";
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay";

interface OrderPanelProps {
  order: Order;
  items: OrderItem[];
  onUpdateQuantity: (itemId: string, change: number) => void;
  onRemoveItem: (itemId: string) => void;
  onCancel: () => void;
  onSubmit: () => void;
}

export function OrderPanel({ 
  order, 
  items, 
  onUpdateQuantity, 
  onRemoveItem, 
  onCancel, 
  onSubmit 
}: OrderPanelProps) {
  console.log("🎨 OrderPanel render - order:", order.id, "items count:", items.length);
  const orderTotal = useMemo(() => 
    items.reduce((sum, item) => sum + item.total_price, 0),
    [items]
  );

  const totalItemCount = useMemo(() =>
    items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  return (
    <Card className="border-blue-500 border-2">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Current Order</CardTitle>
          <Button variant="ghost" size="sm" onClick={onCancel}>
            Cancel
          </Button>
        </div>
        <div className="flex gap-2 mt-2">
          {order.order_type === "TAKEOUT" ? (
            <Badge className="bg-green-600">
              <ShoppingCart className="w-3 h-3 mr-1" />
              Takeout
            </Badge>
          ) : (
            <>
              <Badge className="bg-blue-600">
                <Package className="w-3 h-3 mr-1" />
                {order.table_location?.table_number}
              </Badge>
              <Badge variant="outline">
                {order.guest_count} guests
              </Badge>
            </>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {order.order_type === "DINE_IN" && order.guest_count && order.guest_count > 0 && items.length > 0 && (
          <GuestCountReminder 
            guestCount={order.guest_count} 
            itemCount={totalItemCount} 
          />
        )}

        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">
            Add items from menu below
          </p>
        ) : (
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {items.map(item => (
              <div key={item.id} className="flex items-center gap-2 p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">{item.product_name}</p>
                  <p className="text-xs text-muted-foreground">
                    <CurrencyDisplay amount={item.unit_price} />
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => onUpdateQuantity(item.id, -1)}
                  >
                    <Minus className="w-3 h-3" />
                  </Button>
                  <span className="w-8 text-center font-semibold text-sm">{item.quantity}</span>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => onUpdateQuantity(item.id, 1)}
                  >
                    <Plus className="w-3 h-3" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => onRemoveItem(item.id)}
                  >
                    <Trash2 className="w-3 h-3 text-red-600" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="border-t pt-3 space-y-3">
          <div className="flex justify-between text-xl font-bold">
            <span>Total</span>
            <CurrencyDisplay amount={orderTotal} />
          </div>
          <Button 
            className="w-full h-12 text-base"
            onClick={onSubmit}
            disabled={items.length === 0}
          >
            Submit Order
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
