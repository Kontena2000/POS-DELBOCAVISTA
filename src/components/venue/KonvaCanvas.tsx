import React, { useRef, useEffect } from "react";
import { Stage, Layer, Rect, Circle, Transformer } from "react-konva";
import type { KonvaEventObject } from "konva/lib/Node";
import type {
  FloorPlanElement,
  FloorPlanTable,
} from "@/types";

interface KonvaCanvasProps {
  canvasSize: { width: number; height: number };
  elements: FloorPlanElement[];
  selectedId: string | null;
  onSelectShape: (id: string | null) => void;
  onUpdateElement: (id: string, newAttrs: Partial<FloorPlanElement>) => void;
}

export function KonvaCanvas({
  canvasSize,
  elements,
  selectedId,
  onSelectShape,
  onUpdateElement,
}: KonvaCanvasProps) {
  const trRef = useRef<any>(null);
  const layerRef = useRef<any>(null);

  useEffect(() => {
    if (trRef.current) {
      const selectedNode = layerRef.current?.findOne(`#${selectedId}`);
      if (selectedNode) {
        trRef.current.nodes([selectedNode]);
      } else {
        trRef.current.nodes([]);
      }
      trRef.current.getLayer()?.batchDraw();
    }
  }, [selectedId]);

  const checkDeselect = (e: KonvaEventObject<MouseEvent | TouchEvent>) => {
    const clickedOnEmpty = e.target === e.target.getStage();
    if (clickedOnEmpty) {
      onSelectShape(null);
    }
  };

  const renderShape = (element: FloorPlanElement) => {
    const shapeProps = {
      key: element.id,
      id: element.id,
      x: element.x,
      y: element.y,
      draggable: true,
      onClick: () => onSelectShape(element.id),
      onTap: () => onSelectShape(element.id),
      onDragEnd: (e: KonvaEventObject<DragEvent>) => {
        onUpdateElement(element.id, { x: e.target.x(), y: e.target.y() });
      },
      onTransformEnd: (e: KonvaEventObject<Event>) => {
        const node = e.target;
        const scaleX = node.scaleX();
        const scaleY = node.scaleY();
        node.scaleX(1);
        node.scaleY(1);

        const newAttrs: any = {
          x: node.x(),
          y: node.y(),
        };

        if (
          element.type === "table" ||
          element.type === "wall" ||
          element.type === "door" ||
          element.type === "bar" ||
          element.type === "kitchen" ||
          element.type === "counter"
        ) {
          newAttrs.width = Math.max(5, node.width() * scaleX);
          newAttrs.height = Math.max(5, node.height() * scaleY);
        }
        if (element.type === "table") {
          newAttrs.rotation = node.rotation();
        }

        onUpdateElement(element.id, newAttrs);
      },
    };

    switch (element.type) {
      case "table":
        const tableElement = element as FloorPlanTable;
        return (
          <Rect
            {...shapeProps}
            width={tableElement.width}
            height={tableElement.height}
            fill={tableElement.color || "#cccccc"}
            cornerRadius={5}
            rotation={tableElement.rotation}
          />
        );
      case "seat":
        return (
          <Circle
            {...shapeProps}
            radius={element.radius}
            fill="#888888"
          />
        );
      case "wall":
        return (
          <Rect
            {...shapeProps}
            width={element.width}
            height={element.height}
            fill="#333333"
          />
        );
      case "door":
        return (
          <Rect
            {...shapeProps}
            width={element.width}
            height={element.height}
            fill="#a46a4a"
          />
        );
      case "bar":
        return (
          <Rect
            {...shapeProps}
            width={element.width}
            height={element.height}
            fill="#6d4c41"
            cornerRadius={10}
          />
        );
      case "kitchen":
        return (
          <Rect
            {...shapeProps}
            width={element.width}
            height={element.height}
            fill="#ffecb3"
            stroke="#e0e0e0"
            strokeWidth={2}
          />
        );
      case "counter":
        return (
          <Rect
            {...shapeProps}
            width={element.width}
            height={element.height}
            fill="#e0e0e0"
          />
        );
      default:
        return null;
    }
  };

  return (
    <Stage
      width={canvasSize.width}
      height={canvasSize.height}
      onMouseDown={checkDeselect}
      onTouchStart={checkDeselect}
    >
      <Layer ref={layerRef}>
        {elements.map((el) => renderShape(el))}
        {selectedId && (
          <Transformer
            ref={trRef}
            boundBoxFunc={(oldBox, newBox) => {
              if (newBox.width < 5 || newBox.height < 5) {
                return oldBox;
              }
              return newBox;
            }}
          />
        )}
      </Layer>
    </Stage>
  );
}
