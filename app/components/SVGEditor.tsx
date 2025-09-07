import React, { useState, useEffect, useRef } from "react";

interface SVGElement {
  id: string;
  type: "circle" | "rectangle" | "line";
  x: number;
  y: number;
  width?: number;
  height?: number;
  radius?: number;
  x2?: number;
  y2?: number;
  fill: string;
  stroke: string;
  strokeWidth: number;
}

type Tool = "select" | "circle" | "rectangle" | "line";

export function SVGEditor() {
  const [elements, setElements] = useState<SVGElement[]>([]);
  const [selectedElement, setSelectedElement] = useState<string | null>(null);
  const [activeTool, setActiveTool] = useState<Tool>("select");
  const [viewBox, setViewBox] = useState({
    x: 0,
    y: 0,
    width: 1000,
    height: 600,
  });
  const svgRef = useRef<SVGSVGElement>(null);

  const [isSpacePressed, setIsSpacePressed] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === " ") {
        setIsSpacePressed(true);
      } else if (e.key === "Delete" || e.key === "Backspace") {
        if (selectedElement) {
          setElements((prev) => prev.filter((el) => el.id !== selectedElement));
          setSelectedElement(null);
        }
      } else if (e.key === "v" || e.key === "V") {
        setActiveTool("select");
      } else if (e.key === "c" || e.key === "C") {
        setActiveTool("circle");
      } else if (e.key === "r" || e.key === "R") {
        setActiveTool("rectangle");
      } else if (e.key === "l" || e.key === "L") {
        setActiveTool("line");
      } else if (e.key === "Escape") {
        setSelectedElement(null);
        setActiveTool("select");
      } else if ((e.key === "]" || e.key === "}") && selectedElement) {
        // Bring forward/to front - use same logic as side panel
        const currentIndex = elements.findIndex(el => el.id === selectedElement);
        if (currentIndex === -1) return;

        let newElements = [...elements];
        const element = newElements[currentIndex];

        if (e.shiftKey) {
          // Shift + ] = Bring to Front
          newElements.splice(currentIndex, 1);
          newElements.push(element);
        } else {
          // ] = Bring Forward
          if (currentIndex < newElements.length - 1) {
            [newElements[currentIndex], newElements[currentIndex + 1]] = 
            [newElements[currentIndex + 1], newElements[currentIndex]];
          }
        }
        setElements(newElements);
      } else if ((e.key === "[" || e.key === "{") && selectedElement) {
        // Send backward/to back - use same logic as side panel
        const currentIndex = elements.findIndex(el => el.id === selectedElement);
        if (currentIndex === -1) return;

        let newElements = [...elements];
        const element = newElements[currentIndex];

        if (e.shiftKey) {
          // Shift + [ = Send to Back
          newElements.splice(currentIndex, 1);
          newElements.unshift(element);
        } else {
          // [ = Send Backward
          if (currentIndex > 0) {
            [newElements[currentIndex], newElements[currentIndex - 1]] = 
            [newElements[currentIndex - 1], newElements[currentIndex]];
          }
        }
        setElements(newElements);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === " ") {
        setIsSpacePressed(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [selectedElement, elements]);

  const exportSVG = () => {
    if (!svgRef.current) return;

    const svgData = new XMLSerializer().serializeToString(svgRef.current);
    const svgBlob = new Blob([svgData], {
      type: "image/svg+xml;charset=utf-8",
    });
    const svgUrl = URL.createObjectURL(svgBlob);

    const downloadLink = document.createElement("a");
    downloadLink.href = svgUrl;
    downloadLink.download = "splatly-design.svg";
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);
    URL.revokeObjectURL(svgUrl);
  };

  return (
    <div className="h-screen w-screen bg-gray-50 dark:bg-gray-900 flex">
      {/* Tool Dock - Left Side */}
      <div className="w-16 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col items-center py-4 space-y-2">
        <ToolButton
          icon="👆"
          isActive={activeTool === "select"}
          onClick={() => setActiveTool("select")}
          tooltip="Select (V)"
        />
        <ToolButton
          icon="⭕"
          isActive={activeTool === "circle"}
          onClick={() => setActiveTool("circle")}
          tooltip="Circle (C)"
        />
        <ToolButton
          icon="⬜"
          isActive={activeTool === "rectangle"}
          onClick={() => setActiveTool("rectangle")}
          tooltip="Rectangle (R)"
        />
        <ToolButton
          icon="📏"
          isActive={activeTool === "line"}
          onClick={() => setActiveTool("line")}
          tooltip="Line (L)"
        />

        <div className="border-t border-gray-200 dark:border-gray-600 w-full mt-4 pt-4">
          <button
            onClick={exportSVG}
            className="w-12 h-12 rounded-lg flex items-center justify-center text-lg transition-colors relative group hover:bg-green-100 dark:hover:bg-green-900 text-green-600 dark:text-green-400"
            title="Export SVG"
          >
            💾
            <div className="absolute left-full ml-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
              Export SVG
            </div>
          </button>
        </div>
      </div>

      {/* Canvas - Center */}
      <div className="flex-1 relative overflow-hidden">
        <SVGCanvas
          elements={elements}
          onElementsChange={setElements}
          selectedElement={selectedElement}
          onSelectedElementChange={setSelectedElement}
          activeTool={activeTool}
          viewBox={viewBox}
          onViewBoxChange={setViewBox}
          isSpacePressed={isSpacePressed}
          ref={svgRef}
        />
      </div>

      {/* Properties Panel - Right Side */}
      <div className="w-80 bg-white dark:bg-gray-800 border-l border-gray-200 dark:border-gray-700 flex flex-col">
        <PropertiesPanel
          selectedElement={
            elements.find((el) => el.id === selectedElement) || null
          }
          onElementChange={(updatedElement) => {
            setElements((prev) =>
              prev.map((el) =>
                el.id === updatedElement.id ? updatedElement : el,
              ),
            );
          }}
          elements={elements}
          onElementsChange={setElements}
        />

        {/* Keyboard Shortcuts Help */}
        <div className="mt-auto border-t border-gray-200 dark:border-gray-700 p-4">
          <h3 className="text-sm font-medium mb-2 text-gray-900 dark:text-white">
            Shortcuts
          </h3>
          <div className="text-xs space-y-1 text-gray-600 dark:text-gray-400">
            <div>V - Select tool</div>
            <div>C - Circle tool</div>
            <div>R - Rectangle tool</div>
            <div>L - Line tool</div>
            <div>Delete - Remove selected</div>
            <div>Esc - Deselect</div>
            <div>Scroll - Zoom in/out</div>
            <div>Space + Drag - Pan</div>
            <div className="border-t border-gray-300 dark:border-gray-600 pt-1 mt-2">
              <div className="font-medium mb-1">Layers:</div>
              <div>] - Bring forward</div>
              <div>[ - Send backward</div>
              <div>Shift+] - Bring to front</div>
              <div>Shift+[ - Send to back</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface ToolButtonProps {
  icon: string;
  isActive: boolean;
  onClick: () => void;
  tooltip: string;
}

function ToolButton({ icon, isActive, onClick, tooltip }: ToolButtonProps) {
  return (
    <button
      onClick={onClick}
      className={`w-12 h-12 rounded-lg flex items-center justify-center text-lg transition-colors relative group ${
        isActive
          ? "bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-300"
          : "hover:bg-gray-100 dark:hover:bg-gray-700"
      }`}
      title={tooltip}
    >
      {icon}
      <div className="absolute left-full ml-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
        {tooltip}
      </div>
    </button>
  );
}

interface SVGCanvasProps {
  elements: SVGElement[];
  onElementsChange: (elements: SVGElement[]) => void;
  selectedElement: string | null;
  onSelectedElementChange: (id: string | null) => void;
  activeTool: Tool;
  viewBox: { x: number; y: number; width: number; height: number };
  onViewBoxChange: (viewBox: {
    x: number;
    y: number;
    width: number;
    height: number;
  }) => void;
  isSpacePressed: boolean;
}

const SVGCanvas = React.forwardRef<SVGSVGElement, SVGCanvasProps>(
  (
    {
      elements,
      onElementsChange,
      selectedElement,
      onSelectedElementChange,
      activeTool,
      viewBox,
      onViewBoxChange,
      isSpacePressed,
    },
    ref,
  ) => {
    const [isDrawing, setIsDrawing] = useState(false);
    const [isPanning, setIsPanning] = useState(false);
    const [isDragging, setIsDragging] = useState(false);
    const [startPoint, setStartPoint] = useState({ x: 0, y: 0 });
    const [currentPoint, setCurrentPoint] = useState({ x: 0, y: 0 });
    const [lastMousePos, setLastMousePos] = useState({ x: 0, y: 0 });
    const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

    const screenToSVG = (clientX: number, clientY: number, rect: DOMRect) => {
      const x =
        ((clientX - rect.left) * viewBox.width) / rect.width + viewBox.x;
      const y =
        ((clientY - rect.top) * viewBox.height) / rect.height + viewBox.y;
      return { x, y };
    };

    const handleMouseDown = (e: React.MouseEvent<SVGSVGElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const svgPoint = screenToSVG(e.clientX, e.clientY, rect);

      if (isSpacePressed) {
        setIsPanning(true);
        setLastMousePos({ x: e.clientX, y: e.clientY });
        onSelectedElementChange(null);
      } else if (activeTool === "select") {
        // In select mode without space, we just select elements (no panning)
        onSelectedElementChange(null);
      } else {
        setIsDrawing(true);
        setStartPoint(svgPoint);
        setCurrentPoint(svgPoint);
        onSelectedElementChange(null);
      }
    };

    const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
      if (isPanning) {
        const deltaX = e.clientX - lastMousePos.x;
        const deltaY = e.clientY - lastMousePos.y;

        const rect = e.currentTarget.getBoundingClientRect();
        const scaleX = viewBox.width / rect.width;
        const scaleY = viewBox.height / rect.height;

        onViewBoxChange({
          ...viewBox,
          x: viewBox.x - deltaX * scaleX,
          y: viewBox.y - deltaY * scaleY,
        });

        setLastMousePos({ x: e.clientX, y: e.clientY });
      } else if (isDrawing) {
        const rect = e.currentTarget.getBoundingClientRect();
        const svgPoint = screenToSVG(e.clientX, e.clientY, rect);
        setCurrentPoint(svgPoint);
      } else if (isDragging && selectedElement) {
        const rect = e.currentTarget.getBoundingClientRect();
        const svgPoint = screenToSVG(e.clientX, e.clientY, rect);
        
        const element = elements.find(el => el.id === selectedElement);
        if (element) {
          const newX = svgPoint.x - dragOffset.x;
          const newY = svgPoint.y - dragOffset.y;
          
          let updatedElement = { ...element, x: newX, y: newY };
          
          // For lines, we need to move both points
          if (element.type === "line") {
            const deltaX = newX - element.x;
            const deltaY = newY - element.y;
            updatedElement.x2 = (element.x2 || 0) + deltaX;
            updatedElement.y2 = (element.y2 || 0) + deltaY;
          }
          
          onElementsChange(elements.map(el => 
            el.id === selectedElement ? updatedElement : el
          ));
        }
      }
    };

    const handleMouseUp = (e: React.MouseEvent<SVGSVGElement>) => {
      if (isPanning) {
        setIsPanning(false);
        return;
      }

      if (isDragging) {
        setIsDragging(false);
        return;
      }

      if (!isDrawing) return;

      const rect = e.currentTarget.getBoundingClientRect();
      const svgPoint = screenToSVG(e.clientX, e.clientY, rect);

      const newElement: SVGElement = {
        id: `${activeTool}-${Date.now()}`,
        type: activeTool as any,
        x: startPoint.x,
        y: startPoint.y,
        fill: "#3b82f6",
        stroke: "#1e40af",
        strokeWidth: 2,
      };

      switch (activeTool) {
        case "circle":
          const radius = Math.sqrt(
            Math.pow(svgPoint.x - startPoint.x, 2) +
              Math.pow(svgPoint.y - startPoint.y, 2),
          );
          newElement.radius = Math.max(radius, 5);
          break;
        case "rectangle":
          newElement.width = Math.abs(svgPoint.x - startPoint.x);
          newElement.height = Math.abs(svgPoint.y - startPoint.y);
          newElement.x = Math.min(startPoint.x, svgPoint.x);
          newElement.y = Math.min(startPoint.y, svgPoint.y);
          break;
        case "line":
          newElement.x2 = svgPoint.x;
          newElement.y2 = svgPoint.y;
          newElement.fill = "none";
          break;
      }

      onElementsChange([...elements, newElement]);
      setIsDrawing(false);
      setCurrentPoint({ x: 0, y: 0 });
    };

    const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
      e.preventDefault();

      const rect = e.currentTarget.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      const scaleX = viewBox.width / rect.width;
      const scaleY = viewBox.height / rect.height;

      const svgMouseX = mouseX * scaleX + viewBox.x;
      const svgMouseY = mouseY * scaleY + viewBox.y;

      const scaleFactor = e.deltaY > 0 ? 1.1 : 0.9;
      const newWidth = viewBox.width * scaleFactor;
      const newHeight = viewBox.height * scaleFactor;

      const newX = svgMouseX - (mouseX * newWidth) / rect.width;
      const newY = svgMouseY - (mouseY * newHeight) / rect.height;

      onViewBoxChange({
        x: newX,
        y: newY,
        width: newWidth,
        height: newHeight,
      });
    };

    return (
      <div className="w-full h-full bg-white dark:bg-gray-900">
        <svg
          ref={ref}
          className={`w-full h-full ${
            isSpacePressed
              ? isPanning
                ? "cursor-grabbing"
                : "cursor-grab"
              : activeTool === "select"
              ? "cursor-default"
              : "cursor-crosshair"
          }`}
          viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.width} ${viewBox.height}`}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onWheel={handleWheel}
        >
          {/* Grid Pattern */}
          <defs>
            <pattern
              id="grid"
              width="20"
              height="20"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 20 0 L 0 0 0 20"
                fill="none"
                stroke="#e5e7eb"
                strokeWidth="1"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />

          {/* Render Preview Shape */}
          {isDrawing && (
            (() => {
              const previewProps = {
                fill: "#3b82f6",
                stroke: "#1e40af",
                strokeWidth: 2,
                opacity: 0.5,
                strokeDasharray: "3,3",
              };

              switch (activeTool) {
                case "circle":
                  const radius = Math.sqrt(
                    Math.pow(currentPoint.x - startPoint.x, 2) +
                      Math.pow(currentPoint.y - startPoint.y, 2),
                  );
                  return (
                    <circle
                      cx={startPoint.x}
                      cy={startPoint.y}
                      r={Math.max(radius, 1)}
                      {...previewProps}
                    />
                  );
                case "rectangle":
                  const width = Math.abs(currentPoint.x - startPoint.x);
                  const height = Math.abs(currentPoint.y - startPoint.y);
                  const x = Math.min(startPoint.x, currentPoint.x);
                  const y = Math.min(startPoint.y, currentPoint.y);
                  return (
                    <rect
                      x={x}
                      y={y}
                      width={width}
                      height={height}
                      {...previewProps}
                    />
                  );
                case "line":
                  return (
                    <line
                      x1={startPoint.x}
                      y1={startPoint.y}
                      x2={currentPoint.x}
                      y2={currentPoint.y}
                      {...previewProps}
                      fill="none"
                    />
                  );
                default:
                  return null;
              }
            })()
          )}

          {/* Render Elements */}
          {elements.map((element) => {
            const isSelected = element.id === selectedElement;
            const selectionProps = isSelected
              ? {
                  stroke: "#f59e0b",
                  strokeWidth: element.strokeWidth + 2,
                  strokeDasharray: "5,5",
                }
              : {};

            switch (element.type) {
              case "circle":
                return (
                  <circle
                    key={element.id}
                    cx={element.x}
                    cy={element.y}
                    r={element.radius}
                    fill={element.fill}
                    stroke={element.stroke}
                    strokeWidth={element.strokeWidth}
                    {...selectionProps}
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      if (activeTool === "select" && !isSpacePressed) {
                        onSelectedElementChange(element.id);
                        setIsDragging(true);
                        const rect = e.currentTarget.ownerSVGElement!.getBoundingClientRect();
                        const svgPoint = screenToSVG(e.clientX, e.clientY, rect);
                        setDragOffset({ x: svgPoint.x - element.x, y: svgPoint.y - element.y });
                      }
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!isDragging) {
                        onSelectedElementChange(element.id);
                      }
                    }}
                    className={`${activeTool === "select" ? "cursor-move" : "cursor-pointer"}`}
                  />
                );
              case "rectangle":
                return (
                  <rect
                    key={element.id}
                    x={element.x}
                    y={element.y}
                    width={element.width}
                    height={element.height}
                    fill={element.fill}
                    stroke={element.stroke}
                    strokeWidth={element.strokeWidth}
                    {...selectionProps}
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      if (activeTool === "select" && !isSpacePressed) {
                        onSelectedElementChange(element.id);
                        setIsDragging(true);
                        const rect = e.currentTarget.ownerSVGElement!.getBoundingClientRect();
                        const svgPoint = screenToSVG(e.clientX, e.clientY, rect);
                        setDragOffset({ x: svgPoint.x - element.x, y: svgPoint.y - element.y });
                      }
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!isDragging) {
                        onSelectedElementChange(element.id);
                      }
                    }}
                    className={`${activeTool === "select" ? "cursor-move" : "cursor-pointer"}`}
                  />
                );
              case "line":
                return (
                  <line
                    key={element.id}
                    x1={element.x}
                    y1={element.y}
                    x2={element.x2}
                    y2={element.y2}
                    stroke={element.stroke}
                    strokeWidth={element.strokeWidth}
                    {...selectionProps}
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      if (activeTool === "select" && !isSpacePressed) {
                        onSelectedElementChange(element.id);
                        setIsDragging(true);
                        const rect = e.currentTarget.ownerSVGElement!.getBoundingClientRect();
                        const svgPoint = screenToSVG(e.clientX, e.clientY, rect);
                        setDragOffset({ x: svgPoint.x - element.x, y: svgPoint.y - element.y });
                      }
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!isDragging) {
                        onSelectedElementChange(element.id);
                      }
                    }}
                    className={`${activeTool === "select" ? "cursor-move" : "cursor-pointer"}`}
                  />
                );
              default:
                return null;
            }
          })}
        </svg>
      </div>
    );
  },
);

interface PropertiesPanelProps {
  selectedElement: SVGElement | null;
  onElementChange: (element: SVGElement) => void;
  elements: SVGElement[];
  onElementsChange: (elements: SVGElement[]) => void;
}

function PropertiesPanel({
  selectedElement,
  onElementChange,
  elements,
  onElementsChange,
}: PropertiesPanelProps) {
  if (!selectedElement) {
    return (
      <div className="p-4">
        <h2 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">
          Properties
        </h2>
        <p className="text-gray-500 dark:text-gray-400">
          Select an element to edit its properties
        </p>
      </div>
    );
  }

  const updateProperty = (property: keyof SVGElement, value: any) => {
    onElementChange({ ...selectedElement, [property]: value });
  };

  const moveElement = (direction: "toFront" | "forward" | "backward" | "toBack") => {
    const currentIndex = elements.findIndex(el => el.id === selectedElement.id);
    if (currentIndex === -1) return;

    let newElements = [...elements];
    const element = newElements[currentIndex];

    switch (direction) {
      case "toFront":
        // Remove from current position and add to end (front in SVG)
        newElements.splice(currentIndex, 1);
        newElements.push(element);
        break;
      case "forward":
        // Move one step forward (towards end of array)
        if (currentIndex < newElements.length - 1) {
          [newElements[currentIndex], newElements[currentIndex + 1]] = 
          [newElements[currentIndex + 1], newElements[currentIndex]];
        }
        break;
      case "backward":
        // Move one step backward (towards beginning of array)
        if (currentIndex > 0) {
          [newElements[currentIndex], newElements[currentIndex - 1]] = 
          [newElements[currentIndex - 1], newElements[currentIndex]];
        }
        break;
      case "toBack":
        // Remove from current position and add to beginning (back in SVG)
        newElements.splice(currentIndex, 1);
        newElements.unshift(element);
        break;
    }

    onElementsChange(newElements);
  };

  return (
    <div className="p-4 h-full overflow-y-auto">
      <h2 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">
        Properties
      </h2>

      <div className="space-y-4">
        {/* Layer Controls */}
        <div>
          <label className="block text-sm font-medium mb-2 text-gray-700 dark:text-gray-300">
            Layer Order
          </label>
          <div className="flex gap-1">
            <button
              onClick={() => moveElement("toFront")}
              className="flex-1 px-2 py-1 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded text-xs"
              title="Bring to Front"
            >
              ⬆️ Front
            </button>
            <button
              onClick={() => moveElement("forward")}
              className="flex-1 px-2 py-1 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded text-xs"
              title="Bring Forward"
            >
              ↗️ Up
            </button>
            <button
              onClick={() => moveElement("backward")}
              className="flex-1 px-2 py-1 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded text-xs"
              title="Send Backward"
            >
              ↙️ Down
            </button>
            <button
              onClick={() => moveElement("toBack")}
              className="flex-1 px-2 py-1 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded text-xs"
              title="Send to Back"
            >
              ⬇️ Back
            </button>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
            Fill Color
          </label>
          <div className="flex gap-2">
            <input
              type="color"
              value={selectedElement.fill}
              onChange={(e) => updateProperty("fill", e.target.value)}
              className="w-12 h-10 rounded border border-gray-300 dark:border-gray-600"
            />
            <input
              type="text"
              value={selectedElement.fill}
              onChange={(e) => {
                const value = e.target.value;
                if (/^#([0-9A-F]{3}){1,2}$/i.test(value) || value === "") {
                  updateProperty("fill", value);
                }
              }}
              className="flex-1 px-3 py-2 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm font-mono"
              placeholder="#000000"
            />
            <button
              onClick={() => navigator.clipboard.writeText(selectedElement.fill)}
              className="px-3 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded text-xs"
              title="Copy color"
            >
              📋
            </button>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
            Stroke Color
          </label>
          <div className="flex gap-2">
            <input
              type="color"
              value={selectedElement.stroke}
              onChange={(e) => updateProperty("stroke", e.target.value)}
              className="w-12 h-10 rounded border border-gray-300 dark:border-gray-600"
            />
            <input
              type="text"
              value={selectedElement.stroke}
              onChange={(e) => {
                const value = e.target.value;
                if (/^#([0-9A-F]{3}){1,2}$/i.test(value) || value === "") {
                  updateProperty("stroke", value);
                }
              }}
              className="flex-1 px-3 py-2 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm font-mono"
              placeholder="#000000"
            />
            <button
              onClick={() => navigator.clipboard.writeText(selectedElement.stroke)}
              className="px-3 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded text-xs"
              title="Copy color"
            >
              📋
            </button>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
            Stroke Width
          </label>
          <div className="flex gap-2 items-center">
            <input
              type="range"
              min="0"
              max="20"
              step="1"
              value={selectedElement.strokeWidth}
              onChange={(e) =>
                updateProperty("strokeWidth", parseInt(e.target.value))
              }
              className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700"
            />
            <input
              type="number"
              min="0"
              max="50"
              value={selectedElement.strokeWidth}
              onChange={(e) =>
                updateProperty("strokeWidth", parseInt(e.target.value) || 0)
              }
              className="w-16 px-2 py-1 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm text-center"
            />
            <span className="text-xs text-gray-500 dark:text-gray-400">px</span>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
            X Position
          </label>
          <div className="flex gap-2 items-center">
            <input
              type="range"
              min="-500"
              max="1500"
              step="5"
              value={selectedElement.x}
              onChange={(e) => updateProperty("x", parseInt(e.target.value))}
              className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700"
            />
            <input
              type="number"
              value={Math.round(selectedElement.x)}
              onChange={(e) => updateProperty("x", parseInt(e.target.value) || 0)}
              className="w-20 px-2 py-1 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm text-center"
            />
            <span className="text-xs text-gray-500 dark:text-gray-400">px</span>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
            Y Position
          </label>
          <div className="flex gap-2 items-center">
            <input
              type="range"
              min="-300"
              max="900"
              step="5"
              value={selectedElement.y}
              onChange={(e) => updateProperty("y", parseInt(e.target.value))}
              className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700"
            />
            <input
              type="number"
              value={Math.round(selectedElement.y)}
              onChange={(e) => updateProperty("y", parseInt(e.target.value) || 0)}
              className="w-20 px-2 py-1 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm text-center"
            />
            <span className="text-xs text-gray-500 dark:text-gray-400">px</span>
          </div>
        </div>

        {selectedElement.type === "circle" && (
          <div>
            <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
              Radius
            </label>
            <div className="flex gap-2 items-center">
              <input
                type="range"
                min="1"
                max="200"
                step="1"
                value={selectedElement.radius || 0}
                onChange={(e) =>
                  updateProperty("radius", parseInt(e.target.value))
                }
                className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700"
              />
              <input
                type="number"
                min="1"
                value={Math.round(selectedElement.radius || 0)}
                onChange={(e) =>
                  updateProperty("radius", parseInt(e.target.value) || 1)
                }
                className="w-16 px-2 py-1 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm text-center"
              />
              <span className="text-xs text-gray-500 dark:text-gray-400">px</span>
            </div>
          </div>
        )}

        {selectedElement.type === "rectangle" && (
          <>
            <div>
              <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
                Width
              </label>
              <div className="flex gap-2 items-center">
                <input
                  type="range"
                  min="1"
                  max="400"
                  step="1"
                  value={selectedElement.width || 0}
                  onChange={(e) =>
                    updateProperty("width", parseInt(e.target.value))
                  }
                  className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700"
                />
                <input
                  type="number"
                  min="1"
                  value={Math.round(selectedElement.width || 0)}
                  onChange={(e) =>
                    updateProperty("width", parseInt(e.target.value) || 1)
                  }
                  className="w-16 px-2 py-1 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm text-center"
                />
                <span className="text-xs text-gray-500 dark:text-gray-400">px</span>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
                Height
              </label>
              <div className="flex gap-2 items-center">
                <input
                  type="range"
                  min="1"
                  max="400"
                  step="1"
                  value={selectedElement.height || 0}
                  onChange={(e) =>
                    updateProperty("height", parseInt(e.target.value))
                  }
                  className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700"
                />
                <input
                  type="number"
                  min="1"
                  value={Math.round(selectedElement.height || 0)}
                  onChange={(e) =>
                    updateProperty("height", parseInt(e.target.value) || 1)
                  }
                  className="w-16 px-2 py-1 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm text-center"
                />
                <span className="text-xs text-gray-500 dark:text-gray-400">px</span>
              </div>
            </div>
          </>
        )}

        {selectedElement.type === "line" && (
          <>
            <div>
              <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
                End X
              </label>
              <div className="flex gap-2 items-center">
                <input
                  type="range"
                  min="-500"
                  max="1500"
                  step="5"
                  value={selectedElement.x2 || 0}
                  onChange={(e) => updateProperty("x2", parseInt(e.target.value))}
                  className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700"
                />
                <input
                  type="number"
                  value={Math.round(selectedElement.x2 || 0)}
                  onChange={(e) => updateProperty("x2", parseInt(e.target.value) || 0)}
                  className="w-20 px-2 py-1 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm text-center"
                />
                <span className="text-xs text-gray-500 dark:text-gray-400">px</span>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
                End Y
              </label>
              <div className="flex gap-2 items-center">
                <input
                  type="range"
                  min="-300"
                  max="900"
                  step="5"
                  value={selectedElement.y2 || 0}
                  onChange={(e) => updateProperty("y2", parseInt(e.target.value))}
                  className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700"
                />
                <input
                  type="number"
                  value={Math.round(selectedElement.y2 || 0)}
                  onChange={(e) => updateProperty("y2", parseInt(e.target.value) || 0)}
                  className="w-20 px-2 py-1 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm text-center"
                />
                <span className="text-xs text-gray-500 dark:text-gray-400">px</span>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

