import React, { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { v4 as uuidv4 } from "uuid";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import {
  Square,
  Circle as CircleIcon,
  Minus,
  DoorOpen,
  ConciergeBell,
  ChefHat,
  Trash2,
  Save,
} from "lucide-react";
import type {
  FloorPlan,
  FloorPlanElement,
  FloorPlanTable,
  FloorPlanSeat,
  FloorPlanWall,
  FloorPlanDoor,
  FloorPlanBar,
  FloorPlanKitchen,
  FloorPlanCounter,
  FloorPlanElementType,
} from "@/types";

const KonvaCanvas = dynamic(
  () => import("./KonvaCanvas").then((mod) => mod.KonvaCanvas),
  {
    ssr: false,
    loading: () => <div className="w-full h-full flex items-center justify-center bg-gray-100 dark:bg-gray-800"><p>Loading Canvas...</p></div>
  }
);

interface FloorPlanEditorProps {
  floorPlan: FloorPlan | null;
  onSave: (floorPlan: FloorPlan) => void;
}

export function FloorPlanEditor({ floorPlan, onSave }: FloorPlanEditorProps) {
  const [isMounted, setIsMounted] = useState(false);
  const [elements, setElements] = useState<FloorPlanElement[]>(
    floorPlan?.elements || []
  );
  const [selectedId, selectShape] = useState<string | null>(null);
  const [canvasSize, setCanvasSize] = useState({
    width: floorPlan?.canvas_width || 800,
    height: floorPlan?.canvas_height || 600,
  });

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (floorPlan) {
      setElements(floorPlan.elements);
      setCanvasSize({
        width: floorPlan.canvas_width || 800,
        height: floorPlan.canvas_height || 600,
      });
    }
  }, [floorPlan]);

  const addElement = (type: FloorPlanElementType) => {
    const baseId = uuidv4();
    const baseX = 50;
    const baseY = 50;

    let newElement: FloorPlanElement;

    if (type === "table") {
      newElement = {
        id: baseId,
        type: "table",
        x: baseX,
        y: baseY,
        width: 100,
        height: 60,
        rotation: 0,
        label: "T1",
        seats: 4,
        color: "#cccccc",
      } as FloorPlanTable;
    } else if (type === "seat") {
      newElement = {
        id: baseId,
        type: "seat",
        x: baseX,
        y: baseY,
        radius: 15,
        label: "S1",
      } as FloorPlanSeat;
    } else if (type === "wall") {
      newElement = {
        id: baseId,
        type: "wall",
        x: baseX,
        y: baseY,
        width: 200,
        height: 10,
      } as FloorPlanWall;
    } else if (type === "door") {
      newElement = {
        id: baseId,
        type: "door",
        x: baseX,
        y: baseY,
        width: 80,
        height: 10,
      } as FloorPlanDoor;
    } else if (type === "bar") {
      newElement = {
        id: baseId,
        type: "bar",
        x: baseX,
        y: baseY,
        width: 250,
        height: 80,
      } as FloorPlanBar;
    } else if (type === "kitchen") {
      newElement = {
        id: baseId,
        type: "kitchen",
        x: baseX,
        y: baseY,
        width: 300,
        height: 200,
      } as FloorPlanKitchen;
    } else {
      newElement = {
        id: baseId,
        type: "counter",
        x: baseX,
        y: baseY,
        width: 150,
        height: 60,
      } as FloorPlanCounter;
    }

    setElements([...elements, newElement]);
  };

  const updateElement = (id: string, newAttrs: Partial<FloorPlanElement>) => {
    setElements(
      elements.map((el) =>
        el.id === id ? ({ ...el, ...newAttrs } as FloorPlanElement) : el
      )
    );
  };

  const deleteSelectedElement = () => {
    if (selectedId) {
      setElements(elements.filter((el) => el.id !== selectedId));
      selectShape(null);
    }
  };

  const handleSave = () => {
    const finalFloorPlan: FloorPlan = {
      id: floorPlan?.id || uuidv4(),
      venue_id: floorPlan?.venue_id || "",
      name: floorPlan?.name || "New Floor Plan",
      width_meters: canvasSize.width / 50,
      height_meters: canvasSize.height / 50,
      canvas_width: canvasSize.width,
      canvas_height: canvasSize.height,
      elements: elements,
    };
    onSave(finalFloorPlan);
  };

  const selectedElement = elements.find((el) => el.id === selectedId);

  const renderElementSettings = () => {
    if (!selectedElement) {
      return (
        <p className="text-sm text-muted-foreground">
          Select an element to edit its properties.
        </p>
      );
    }

    const isResizable =
      selectedElement.type === "table" ||
      selectedElement.type === "wall" ||
      selectedElement.type === "door" ||
      selectedElement.type === "bar" ||
      selectedElement.type === "kitchen" ||
      selectedElement.type === "counter";

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="font-medium capitalize">
            {selectedElement.type} Settings
          </span>
          <Button
            variant="destructive"
            size="sm"
            onClick={deleteSelectedElement}
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>

        {selectedElement.type === "table" && (
          <>
            <div className="space-y-2">
              <Label htmlFor="label">Label</Label>
              <Input
                id="label"
                value={selectedElement.label}
                onChange={(e) =>
                  updateElement(selectedId!, { label: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="seats">Seats</Label>
              <Input
                id="seats"
                type="number"
                value={selectedElement.seats}
                onChange={(e) =>
                  updateElement(selectedId!, {
                    seats: parseInt(e.target.value) || 0,
                  })
                }
              />
            </div>
          </>
        )}

        {selectedElement.type === "seat" && (
          <div className="space-y-2">
            <Label htmlFor="label">Label</Label>
            <Input
              id="label"
              value={selectedElement.label}
              onChange={(e) =>
                updateElement(selectedId!, { label: e.target.value })
              }
            />
          </div>
        )}

        {isResizable && (
          <>
            <div className="space-y-2">
              <Label htmlFor="width">Width</Label>
              <Input
                id="width"
                type="number"
                value={(selectedElement as any).width}
                onChange={(e) =>
                  updateElement(selectedId!, {
                    width: parseInt(e.target.value) || 0,
                  } as any)
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="height">Height</Label>
              <Input
                id="height"
                type="number"
                value={(selectedElement as any).height}
                onChange={(e) =>
                  updateElement(selectedId!, {
                    height: parseInt(e.target.value) || 0,
                  } as any)
                }
              />
            </div>
          </>
        )}

        {selectedElement.type === "table" && (
          <>
            <div className="space-y-2">
              <Label htmlFor="rotation">Rotation</Label>
              <div className="flex items-center gap-2">
                <Slider
                  id="rotation"
                  min={0}
                  max={360}
                  step={1}
                  value={[selectedElement.rotation]}
                  onValueChange={([val]) =>
                    updateElement(selectedId!, { rotation: val } as any)
                  }
                />
                <Input
                  type="number"
                  value={selectedElement.rotation}
                  className="w-20"
                  onChange={(e) =>
                    updateElement(selectedId!, {
                      rotation: parseInt(e.target.value) || 0,
                    } as any)
                  }
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="color">Color</Label>
              <Input
                id="color"
                type="color"
                value={selectedElement.color}
                onChange={(e) =>
                  updateElement(selectedId!, { color: e.target.value } as any)
                }
              />
            </div>
          </>
        )}
      </div>
    );
  };

  if (!isMounted) {
    return (
      <div className="flex items-center justify-center h-[600px] border rounded-lg bg-muted/20">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-sm text-muted-foreground">
            Loading floor plan editor...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex gap-4 h-[600px]">
      <div className="w-1/4 p-4 border rounded-lg bg-slate-50 space-y-4 overflow-y-auto">
        <h3 className="font-semibold text-lg">Tools</h3>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={() => addElement("table")}>
            <Square className="w-4 h-4 mr-2" /> Table
          </Button>
          <Button variant="outline" onClick={() => addElement("seat")}>
            <CircleIcon className="w-4 h-4 mr-2" /> Seat
          </Button>
          <Button variant="outline" onClick={() => addElement("wall")}>
            <Minus className="w-4 h-4 mr-2" /> Wall
          </Button>
          <Button variant="outline" onClick={() => addElement("door")}>
            <DoorOpen className="w-4 h-4 mr-2" /> Door
          </Button>
          <Button variant="outline" onClick={() => addElement("bar")}>
            <ConciergeBell className="w-4 h-4 mr-2" /> Bar
          </Button>
          <Button variant="outline" onClick={() => addElement("kitchen")}>
            <ChefHat className="w-4 h-4 mr-2" /> Kitchen
          </Button>
          <Button variant="outline" onClick={() => addElement("counter")}>
            <Minus className="w-4 h-4 mr-2" /> Counter
          </Button>
        </div>
        <hr />
        <h3 className="font-semibold text-lg">Settings</h3>
        {renderElementSettings()}
        <div className="!mt-auto pt-4 border-t">
          <Button onClick={handleSave} className="w-full">
            <Save className="w-4 h-4 mr-2" /> Save Floor Plan
          </Button>
        </div>
      </div>
      <div className="w-3/4 border rounded-lg overflow-hidden bg-white">
        <KonvaCanvas
          canvasSize={canvasSize}
          elements={elements}
          selectedId={selectedId}
          onSelectShape={selectShape}
          onUpdateElement={updateElement}
        />
      </div>
    </div>
  );
}
