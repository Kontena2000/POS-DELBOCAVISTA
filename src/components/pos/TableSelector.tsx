import React, { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Users } from "lucide-react";
import type { Order, OrderStatus, FloorPlan } from "@/types";

interface TableSelectorProps {
  floorPlan: FloorPlan | null;
  orders: Order[];
  onTableSelect: (tableId: string, tableLabel: string, guestCount: number) => void;
  onSkipTableSelection?: () => void;
}

const getTableStatus = (tableId: string, orders: Order[]): { 
  status: OrderStatus | "AVAILABLE"; 
  orderCount: number;
  guestCount: number;
  latestOrderTime?: string;
} => {
  const tableOrders = orders.filter(
    (order) => order.table_location?.table_number === tableId && 
    order.status !== "PAID" && 
    order.status !== "CANCELLED"
  );
  
  if (tableOrders.length === 0) {
    return { status: "AVAILABLE", orderCount: 0, guestCount: 0 };
  }

  const latestOrder = tableOrders.sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  )[0];
  
  const guestCount = tableOrders.reduce((acc, order) => acc + (order.guest_count || 0), 0);

  return {
    status: latestOrder.status as OrderStatus,
    orderCount: tableOrders.length,
    guestCount: guestCount,
    latestOrderTime: latestOrder.created_at
  };
};

const getStatusColor = (status: OrderStatus | "AVAILABLE"): string => {
  switch (status) {
    case "OPEN": return "bg-blue-500 hover:bg-blue-600";
    case "SUBMITTED": return "bg-orange-500 hover:bg-orange-600";
    case "IN_PROGRESS": return "bg-yellow-500 hover:bg-yellow-600";
    case "READY": return "bg-green-500 hover:bg-green-600";
    case "SERVED": return "bg-violet-500 hover:bg-violet-600";
    case "AVAILABLE": return "bg-gray-300 hover:bg-gray-400 dark:bg-gray-600 dark:hover:bg-gray-500";
    default: return "bg-gray-500 hover:bg-gray-600";
  }
};

const getStatusLabel = (status: OrderStatus | "AVAILABLE"): string => {
  switch (status) {
    case "OPEN": return "Open";
    case "SUBMITTED": return "Submitted";
    case "IN_PROGRESS": return "In Progress";
    case "READY": return "Ready";
    case "SERVED": return "Served";
    case "AVAILABLE": return "Available";
    default: return "Unknown";
  }
};

export const TableSelector: React.FC<TableSelectorProps> = ({ 
  floorPlan, 
  orders, 
  onTableSelect, 
  onSkipTableSelection 
}) => {
  const [selectedGuestCount, setSelectedGuestCount] = useState<number>(2);
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [customGuestCount, setCustomGuestCount] = useState("");

  const tables = useMemo(() => {
    if (!floorPlan?.elements) return [];
    return floorPlan.elements
      .filter(element => element.type === 'table')
      .map(element => ({
        id: element.id,
        label: element.label,
        ...getTableStatus(element.id, orders)
      }))
      .sort((a, b) => {
        const aNum = parseInt(a.label.replace(/\D/g, '')) || 0;
        const bNum = parseInt(b.label.replace(/\D/g, '')) || 0;
        return aNum - bNum;
      });
  }, [floorPlan, orders]);

  const handleTableSelect = (tableId: string, tableLabel: string) => {
    onTableSelect(tableId, tableLabel, selectedGuestCount);
  };

  const handleCustomGuestCount = () => {
    const count = parseInt(customGuestCount);
    if (count && count > 0) {
      setSelectedGuestCount(count);
      setShowCustomInput(false);
      setCustomGuestCount("");
    }
  };

  if (!floorPlan) {
    return (
      <div className="flex flex-col items-center justify-center h-full min-h-[400px] p-8 gap-6">
        <div className="text-center space-y-2">
          <h3 className="text-lg font-semibold text-foreground">No Floor Plan Available</h3>
          <p className="text-sm text-muted-foreground max-w-md">
            This venue doesn't have a floor plan configured yet. You can still proceed with your order without table assignment.
          </p>
        </div>
        
        {onSkipTableSelection && (
          <Button 
            onClick={onSkipTableSelection}
            size="lg"
            className="min-w-[200px]"
          >
            Continue Without Table
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full gap-6 p-4">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center gap-2">
            <Users className="w-5 h-5" />
            Select Number of Guests
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!showCustomInput ? (
            <div className="grid grid-cols-5 gap-3">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((count) => (
                <Button
                  key={count}
                  onClick={() => setSelectedGuestCount(count)}
                  variant={selectedGuestCount === count ? "default" : "outline"}
                  size="lg"
                  className="h-20 text-lg font-semibold"
                >
                  {count}
                </Button>
              ))}
              <Button
                onClick={() => setShowCustomInput(true)}
                variant={selectedGuestCount >= 10 ? "default" : "outline"}
                size="lg"
                className="h-20 text-lg font-semibold"
              >
                10+
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex gap-3">
                <Input
                  type="number"
                  min="10"
                  placeholder="Enter guest count"
                  value={customGuestCount}
                  onChange={(e) => setCustomGuestCount(e.target.value)}
                  className="text-2xl h-16 text-center"
                  autoFocus
                />
                <Button
                  onClick={handleCustomGuestCount}
                  size="lg"
                  className="h-16 px-8"
                >
                  Confirm
                </Button>
              </div>
              <Button
                onClick={() => {
                  setShowCustomInput(false);
                  setCustomGuestCount("");
                }}
                variant="outline"
                className="w-full"
              >
                Back to Quick Select
              </Button>
            </div>
          )}
          
          {!showCustomInput && selectedGuestCount >= 1 && (
            <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-950 rounded-lg border border-blue-200 dark:border-blue-800 text-center">
              <p className="text-sm font-medium text-blue-900 dark:text-blue-100">
                Selected: <span className="text-lg font-bold">{selectedGuestCount}</span> {selectedGuestCount === 1 ? "Guest" : "Guests"}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="flex-1 overflow-hidden">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Select Table</CardTitle>
        </CardHeader>
        <CardContent className="overflow-y-auto max-h-[calc(100vh-400px)]">
          <div className="grid grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3">
            {tables.map((table) => (
              <Button
                key={table.id}
                onClick={() => handleTableSelect(table.id, table.label)}
                className={`h-24 flex flex-col items-center justify-center gap-2 relative ${getStatusColor(table.status)}`}
                size="lg"
              >
                <span className="text-2xl font-bold text-white">
                  {table.label}
                </span>
                
                {table.status !== "AVAILABLE" && (
                  <div className="absolute top-1 right-1">
                    <Badge 
                      variant="secondary" 
                      className="text-xs bg-white/90 text-gray-900"
                    >
                      {table.guestCount} <Users className="w-3 h-3 ml-1 inline" />
                    </Badge>
                  </div>
                )}
                
                <span className="text-xs text-white font-medium">
                  {getStatusLabel(table.status)}
                </span>
              </Button>
            ))}
          </div>
          
          {tables.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              No tables configured in floor plan
            </div>
          )}
        </CardContent>
      </Card>

      {onSkipTableSelection && (
        <Button 
          onClick={() => onSkipTableSelection()}
          variant="outline"
          size="lg"
          className="w-full"
        >
          Skip Table Selection
        </Button>
      )}
    </div>
  );
};
