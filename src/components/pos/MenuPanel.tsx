import { useMemo, useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import type { MenuProduct } from "@/types";
import { CurrencyDisplay } from "@/components/shared/CurrencyDisplay";
import { useOrderStore } from "@/stores/orderStore";
import { menuService } from "@/services/menuService";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

interface MenuPanelProps {
  selectedCategory: string;
  onCategoryChange: (category: string) => void;
  onItemSelect: (item: MenuProduct) => void;
  venueId: string;
  selectedMenuId?: string;
}

export function MenuPanel({ 
  venueId, 
  selectedCategory, 
  onCategoryChange, 
  onItemSelect,
  selectedMenuId 
}: MenuPanelProps) {
  console.log("🎨 MenuPanel render - venueId:", venueId, "selectedMenuId:", selectedMenuId);
  const [menuItems, setMenuItems] = useState<MenuProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [debugInfo, setDebugInfo] = useState<string>("");
  const { toast } = useToast();

  const loadMenuItems = async () => {
    try {
      setLoading(true);
      console.log("🔍 MenuPanel: Loading menu items for venue:", venueId);
      
      if (!selectedMenuId) {
        console.log("⚠️ MenuPanel: No menu selected yet");
        setDebugInfo("No menu selected. Please wait for menu selection...");
        setMenuItems([]);
        setLoading(false);
        return;
      }

      console.log("📋 MenuPanel: Loading products for selected menu:", selectedMenuId);
      const products = await menuService.getMenuAssignments(selectedMenuId);
      console.log(`✨ MenuPanel: Loaded ${products.length} products from selected menu`);
      
      setMenuItems(products);
      setDebugInfo(`Loaded ${products.length} products from active menu`);
    } catch (error) {
      console.error("❌ MenuPanel: Failed to load menu items:", error);
      setDebugInfo(`Error: ${error instanceof Error ? error.message : "Unknown error"}`);
      toast({
        title: "Error",
        description: "Failed to load menu items. Please refresh the page.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMenuItems();
  }, [venueId, selectedMenuId]);

  const categories = useMemo(() => 
    ["All", ...Array.from(new Set(menuItems.map(item => item.category || "Uncategorized")))],
    [menuItems]
  );

  const filteredItems = useMemo(() => 
    selectedCategory === "All" 
      ? menuItems 
      : menuItems.filter(item => (item.category || "Uncategorized") === selectedCategory),
    [selectedCategory, menuItems]
  );

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <div className="text-center">
            <Loader2 className="w-8 h-8 animate-spin text-muted-foreground mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">Loading menu...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-lg">Menu</CardTitle>
        {debugInfo && (
          <p className="text-xs text-muted-foreground mt-1">{debugInfo}</p>
        )}
        <div className="flex gap-2 overflow-x-auto pb-2 -mx-2 px-2">
          {categories.map(category => (
            <Button
              key={category}
              variant={selectedCategory === category ? "default" : "outline"}
              size="sm"
              className="shrink-0"
              onClick={() => onCategoryChange(category)}
            >
              {category}
            </Button>
          ))}
        </div>
      </CardHeader>
      <CardContent>
        {menuItems.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <p className="font-semibold mb-3">No menu items available</p>
            <div className="text-xs space-y-2 text-left max-w-xs mx-auto bg-slate-50 dark:bg-slate-900 p-4 rounded-lg">
              <p className="font-semibold">Setup checklist:</p>
              <ul className="space-y-1.5 ml-4">
                <li>✓ Create a menu in venue settings</li>
                <li>✓ Toggle the menu to "Active"</li>
                <li>✓ Assign products to the menu</li>
              </ul>
              <p className="text-xs text-muted-foreground mt-3 pt-2 border-t">
                Debug: {debugInfo || "No debug info available"}
              </p>
            </div>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <p>No items in "{selectedCategory}" category</p>
            <Button 
              variant="ghost" 
              size="sm" 
              className="mt-2"
              onClick={() => onCategoryChange("All")}
            >
              Show all items
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {filteredItems.map(item => (
              <Card 
                key={item.id} 
                className="cursor-pointer hover:shadow-md transition-all active:scale-95"
                onClick={() => onItemSelect(item)}
              >
                <CardContent className="p-3">
                  <h3 className="font-semibold text-sm">{item.name}</h3>
                  {item.category && (
                    <p className="text-xs text-muted-foreground">{item.category}</p>
                  )}
                  <p className="text-base font-bold mt-1">
                    <CurrencyDisplay amount={item.default_selling_price} />
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
