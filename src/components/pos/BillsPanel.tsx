import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Receipt, CreditCard } from "lucide-react";
import { Bill } from "@/types";
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay";
import { TimeDisplay } from "@/components/shared/TimeDisplay";

interface BillsPanelProps {
  bills: Bill[];
  onPayBill: (bill: Bill) => void;
}

export function BillsPanel({ bills, onPayBill }: BillsPanelProps) {
  if (bills.length === 0) {
    return (
      <div className="text-center py-16">
        <Receipt className="w-16 h-16 mx-auto mb-4 opacity-20" />
        <p className="text-lg font-medium">No Outstanding Bills</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {bills.map(bill => (
        <Card key={bill.id}>
          <CardContent className="p-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xl font-bold">{bill.table_number}</h3>
                  <p className="text-xs text-muted-foreground">
                    <TimeDisplay date={bill.created_at} format="time" />
                  </p>
                </div>
                <Badge variant={bill.status === "OPEN" ? "default" : "secondary"}>
                  {bill.status}
                </Badge>
              </div>

              <div className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <CurrencyDisplay amount={bill.subtotal} />
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Tax & Service</span>
                  <CurrencyDisplay amount={bill.tax + bill.service_charge} />
                </div>
                {bill.payments.length > 0 && (
                  <div className="flex justify-between text-green-600">
                    <span>Paid</span>
                    <span>-<CurrencyDisplay amount={bill.payments.reduce((sum, p) => sum + p.amount, 0)} /></span>
                  </div>
                )}
              </div>

              <div className="border-t pt-3">
                <div className="flex justify-between items-center mb-3">
                  <span className="text-sm font-medium">Outstanding</span>
                  <span className="text-2xl font-bold text-orange-600">
                    <CurrencyDisplay amount={bill.outstanding_amount} />
                  </span>
                </div>
                <Button 
                  onClick={() => onPayBill(bill)}
                  className="w-full h-12"
                >
                  <CreditCard className="w-4 h-4 mr-2" />
                  Pay Bill
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
