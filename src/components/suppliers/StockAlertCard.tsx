import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TrendingDown, PackagePlus } from "lucide-react";

interface StockAlert {
  product_id: string;
  product_name: string;
  current_stock: number;
  reorder_level: number;
  suggested_order_qty: number;
  supplier_id: string;
  supplier_name: string;
}

interface StockAlertCardProps {
  alerts: StockAlert[];
  onQuickOrder?: (alert: StockAlert) => void;
}

export function StockAlertCard({ alerts, onQuickOrder }: StockAlertCardProps) {
  if (alerts.length === 0) return null;

  return (
    <Card className="border-orange-200 dark:border-orange-900 bg-orange-50 dark:bg-orange-950">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingDown className="w-5 h-5 text-orange-600" />
            <CardTitle className="text-orange-900 dark:text-orange-100">
              Low Stock Alerts
            </CardTitle>
          </div>
          <Badge variant="secondary">{alerts.length} items</Badge>
        </div>
        <CardDescription>
          These items are below their reorder levels and need replenishment.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {alerts.map((alert) => (
            <div
              key={alert.product_id}
              className="flex items-center justify-between bg-white dark:bg-gray-900 p-4 rounded-lg"
            >
              <div className="flex-1">
                <div className="font-medium">{alert.product_name}</div>
                <div className="text-sm text-muted-foreground">
                  {alert.supplier_name} • Stock: {alert.current_stock} (Min:{" "}
                  {alert.reorder_level})
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <div className="text-sm text-muted-foreground">Suggested</div>
                  <div className="font-semibold">
                    {alert.suggested_order_qty} units
                  </div>
                </div>
                {onQuickOrder && (
                  <Button size="sm" onClick={() => onQuickOrder(alert)}>
                    <PackagePlus className="w-4 h-4 mr-2" />
                    Quick Order
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
