import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertTriangle, Send, Edit } from "lucide-react";
import { formatCurrency } from "@/lib/formatters";
import { PurchaseOrder, PurchaseOrderItem } from "@/types";

interface PurchaseOrderCardProps {
  order: PurchaseOrder;
  onEdit?: (id: string) => void;
  onSend?: (id: string) => void;
  onSelectAll?: (supplierId: string, items: string[]) => void;
  selectedItems?: string[];
}

export function PurchaseOrderCard({ 
  order, 
  onEdit, 
  onSend,
  onSelectAll,
  selectedItems = []
}: PurchaseOrderCardProps) {
  const allSelected = order.purchase_order_items.every(item => selectedItems.includes(item.id));
  const thresholdCount = order.purchase_order_items.filter(i => (i as any).auto_generated).length;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <CardTitle>{order.supplier?.name || "Unknown Supplier"}</CardTitle>
            <Badge variant="secondary">{order.purchase_order_items.length} items</Badge>
            {thresholdCount > 0 && (
              <Badge variant="destructive" className="gap-1">
                <AlertTriangle className="h-3 w-3" />
                {thresholdCount} auto
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-2">
            <div className="text-right mr-4">
              <p className="text-sm text-muted-foreground">Total</p>
              <p className="text-lg font-bold">{formatCurrency(order.total)}</p>
            </div>
            {onEdit && (
              <Button variant="outline" size="sm" onClick={() => onEdit(order.id)}>
                <Edit className="h-4 w-4 mr-2" />
                Edit
              </Button>
            )}
            {onSend && (
              <Button size="sm" onClick={() => onSend(order.id)}>
                <Send className="h-4 w-4 mr-2" />
                Send
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              {onSelectAll && (
                <TableHead className="w-12">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={() => onSelectAll(order.id, order.purchase_order_items.map(i => i.id))}
                    className="rounded border-gray-300"
                  />
                </TableHead>
              )}
              <TableHead>Product</TableHead>
              <TableHead className="text-right">Quantity</TableHead>
              <TableHead className="text-right">Unit Price</TableHead>
              <TableHead className="text-right">Total</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {order.purchase_order_items.map((item) => (
              <TableRow key={item.id}>
                {onSelectAll && (
                  <TableCell>
                    <input
                      type="checkbox"
                      checked={selectedItems.includes(item.id)}
                      readOnly
                      className="rounded border-gray-300"
                    />
                  </TableCell>
                )}
                <TableCell className="font-medium">{item.product_name}</TableCell>
                <TableCell className="text-right">
                  {item.quantity_to_order} {item.unit}
                </TableCell>
                <TableCell className="text-right">{formatCurrency(item.cost_price || 0)}</TableCell>
                <TableCell className="text-right font-medium">
                  {formatCurrency(item.total_price || 0)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
