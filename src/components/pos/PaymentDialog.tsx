import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CreditCard, Wallet, QrCode, Bitcoin, Building2 } from "lucide-react";
import { Bill, PaymentMethod } from "@/types";
import { formatCurrency } from "@/lib/formatters";

interface PaymentDialogProps {
  bill: Bill;
  open: boolean;
  onClose: () => void;
  onPaymentComplete: (billId: string, method: PaymentMethod, amount: number) => void;
}

export function PaymentDialog({ bill, open, onClose, onPaymentComplete }: PaymentDialogProps) {
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod | null>(null);
  const [customAmount, setCustomAmount] = useState<number>(bill.outstanding_amount);

  const paymentMethods = [
    { method: "CASH" as PaymentMethod, label: "Cash", icon: Wallet, color: "text-green-600" },
    { method: "CARD" as PaymentMethod, label: "Card", icon: CreditCard, color: "text-blue-600" },
    { method: "QRIS" as PaymentMethod, label: "QRIS", icon: QrCode, color: "text-purple-600" },
    { method: "BITCOIN" as PaymentMethod, label: "Bitcoin", icon: Bitcoin, color: "text-orange-600" },
    { method: "BANK_TRANSFER" as PaymentMethod, label: "Bank Transfer", icon: Building2, color: "text-indigo-600" },
  ];

  const handlePayment = () => {
    if (!selectedMethod) return;
    onPaymentComplete(bill.id, selectedMethod, customAmount);
    onClose();
  };

  const quickAmounts = [
    bill.outstanding_amount,
    Math.ceil(bill.outstanding_amount / 50000) * 50000,
    Math.ceil(bill.outstanding_amount / 100000) * 100000,
  ].filter((v, i, a) => a.indexOf(v) === i);

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Process Payment - {bill.table_number}</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded-lg space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span>
              <span>{formatCurrency(bill.subtotal)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Tax (10%)</span>
              <span>{formatCurrency(bill.tax)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Service Charge (5%)</span>
              <span>{formatCurrency(bill.service_charge)}</span>
            </div>
            <div className="border-t pt-2 flex justify-between font-bold text-lg">
              <span>Total</span>
              <span>{formatCurrency(bill.total)}</span>
            </div>
            {bill.payments.length > 0 && (
              <>
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>Paid</span>
                  <span>
                    -{formatCurrency(bill.payments.reduce((sum, p) => sum + p.amount, 0))}
                  </span>
                </div>
                <div className="border-t pt-2 flex justify-between font-bold text-lg text-orange-600">
                  <span>Outstanding</span>
                  <span>{formatCurrency(bill.outstanding_amount)}</span>
                </div>
              </>
            )}
          </div>

          <div>
            <label className="text-sm font-medium mb-3 block">Select Payment Method</label>
            <div className="grid grid-cols-3 gap-3">
              {paymentMethods.map((pm) => {
                const Icon = pm.icon;
                return (
                  <Button
                    key={pm.method}
                    variant={selectedMethod === pm.method ? "default" : "outline"}
                    className="h-24 flex-col gap-2"
                    onClick={() => setSelectedMethod(pm.method)}
                  >
                    <Icon className={`w-8 h-8 ${selectedMethod === pm.method ? "text-white" : pm.color}`} />
                    <span>{pm.label}</span>
                  </Button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="text-sm font-medium mb-3 block">Payment Amount</label>
            <div className="grid grid-cols-3 gap-3 mb-3">
              {quickAmounts.map((amount) => (
                <Button
                  key={amount}
                  variant={customAmount === amount ? "default" : "outline"}
                  onClick={() => setCustomAmount(amount)}
                >
                  {formatCurrency(amount)}
                </Button>
              ))}
            </div>
            <input
              type="number"
              value={customAmount}
              onChange={(e) => setCustomAmount(Number(e.target.value))}
              className="w-full px-4 py-3 border rounded-lg text-lg font-semibold text-right"
              min={0}
              max={bill.outstanding_amount}
            />
            {customAmount < bill.outstanding_amount && (
              <p className="text-sm text-orange-600 mt-2">
                Partial payment: {formatCurrency(bill.outstanding_amount - customAmount)} will remain outstanding
              </p>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button 
            onClick={handlePayment} 
            disabled={!selectedMethod || customAmount <= 0}
            className="gap-2"
          >
            Process Payment {formatCurrency(customAmount)}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
