import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Package, AlertCircle, CheckCircle2 } from "lucide-react";
import { Order, OrderItem } from "@/types";
import { getOrderAge, getStatusBadge } from "@/lib/posHelpers";
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay";

interface ProcessingPanelProps {
  orders: Order[];
  orderItems: { [orderId: string]: OrderItem[] };
  onReportIssue: (order: Order) => void;
}

export function ProcessingPanel({ orders, orderItems, onReportIssue }: ProcessingPanelProps) {
  if (orders.length === 0) {
    return (
      <div className="text-center py-16">
        <Package className="w-16 h-16 mx-auto mb-4 opacity-20" />
        <p className="text-lg font-medium">No Orders Processing</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {orders.map((order) => {
        const age = getOrderAge(order.submitted_at || order.created_at);
        const statusInfo = getStatusBadge(order.status);
        const items = orderItems[order.id] || [];
        const hasIssues = order.issues && order.issues.length > 0;

        return (
          <Card key={order.id} className={hasIssues ? "border-orange-500" : ""}>
            <CardContent className="p-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="text-2xl font-bold">
                        {order.order_type === "TAKEOUT" ? "Takeout" : order.table_location?.table_number}
                      </h3>
                      <Badge variant={statusInfo.variant} className={statusInfo.color}>
                        {statusInfo.label}
                      </Badge>
                      {order.order_type === "TAKEOUT" && (
                        <Badge variant="outline" className="bg-green-50 dark:bg-green-950">
                          Takeout
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {order.order_type === "DINE_IN" && `${order.guest_count} guests • `}
                      {age}m ago
                    </p>
                  </div>
                  {order.status === "READY" ? (
                    <div className="flex items-center gap-1 text-green-600">
                      <CheckCircle2 className="w-5 h-5" />
                      <span className="text-sm font-semibold">Ready!</span>
                    </div>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onReportIssue(order)}
                    >
                      <AlertCircle className="w-4 h-4 mr-1" />
                      Issue
                    </Button>
                  )}
                </div>

                {hasIssues && (
                  <div className="bg-orange-50 dark:bg-orange-950 border border-orange-200 dark:border-orange-800 rounded-lg p-2">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 text-orange-600 mt-0.5 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-sm text-orange-900 dark:text-orange-100">Issue Reported</p>
                        {order.issues?.map((issue) => (
                          <p key={issue.id} className="text-xs text-orange-800 dark:text-orange-200 mt-1">
                            {issue.issue_type}: {issue.description}
                          </p>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  {items.map((item) => (
                    <div key={item.id} className="flex items-center justify-between p-2 bg-slate-50 dark:bg-slate-800 rounded-lg">
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate">{item.product_name}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-sm">x{item.quantity}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border-t pt-2 flex justify-between items-center">
                  <span className="font-semibold text-sm">Total</span>
                  <span className="text-lg font-bold">
                    <CurrencyDisplay amount={order.total} />
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
