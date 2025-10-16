import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Package, ShoppingCart } from "lucide-react";

interface OrderTypeSelectorProps {
  onSelectType: (type: "DINE_IN" | "TAKEOUT") => void;
  onCancel: () => void;
}

export function OrderTypeSelector({ onSelectType, onCancel }: OrderTypeSelectorProps) {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle className="text-xl text-center">Select Order Type</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Card 
            className="cursor-pointer hover:shadow-lg transition-all active:scale-95 border-2 hover:border-blue-500"
            onClick={() => onSelectType("DINE_IN")}
          >
            <CardContent className="p-6 text-center space-y-3">
              <div className="w-16 h-16 mx-auto bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center">
                <Package className="w-8 h-8 text-blue-600" />
              </div>
              <div>
                <h3 className="text-xl font-bold">Dine In</h3>
                <p className="text-sm text-muted-foreground mt-1">Select table and take order</p>
              </div>
            </CardContent>
          </Card>

          <Card 
            className="cursor-pointer hover:shadow-lg transition-all active:scale-95 border-2 hover:border-green-500"
            onClick={() => onSelectType("TAKEOUT")}
          >
            <CardContent className="p-6 text-center space-y-3">
              <div className="w-16 h-16 mx-auto bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center">
                <ShoppingCart className="w-8 h-8 text-green-600" />
              </div>
              <div>
                <h3 className="text-xl font-bold">Takeout</h3>
                <p className="text-sm text-muted-foreground mt-1">Order for takeaway</p>
              </div>
            </CardContent>
          </Card>

          <Button variant="outline" className="w-full h-12" onClick={onCancel}>
            Cancel
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
