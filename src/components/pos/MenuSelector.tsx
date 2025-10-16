import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ChefHat, Check } from "lucide-react";
import type { Menu } from "@/services/menuService";

interface MenuSelectorProps {
  menus: Menu[];
  onSelect: (menuId: string) => void;
  onCancel?: () => void;
}

export function MenuSelector({ menus, onSelect, onCancel }: MenuSelectorProps) {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ChefHat className="w-5 h-5" />
            Select Menu
          </CardTitle>
          <CardDescription>
            Multiple menus are active. Choose which menu to use for this POS session.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {menus.map((menu) => (
            <Button
              key={menu.id}
              variant="outline"
              className="w-full justify-start h-auto py-4 px-4"
              onClick={() => onSelect(menu.id)}
            >
              <div className="flex items-center gap-3 w-full">
                <ChefHat className="w-5 h-5 text-muted-foreground" />
                <div className="flex-1 text-left">
                  <p className="font-semibold">{menu.name}</p>
                  <p className="text-xs text-muted-foreground">Tap to select this menu</p>
                </div>
              </div>
            </Button>
          ))}
          
          {onCancel && (
            <Button
              variant="ghost"
              className="w-full mt-4"
              onClick={onCancel}
            >
              Cancel
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
}