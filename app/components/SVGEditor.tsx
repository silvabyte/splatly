import React, { useState, useEffect, useRef } from "react";

// Default visual theme for new shapes
const THEME = {
  accent: "#4f46e5", // indigo-600
  accentDark: "#4338ca", // indigo-700
  fillAlpha: 0.12,
  strokeAlpha: 0.95,
  strokeWidth: 2,
  cornerRadius: 12,
  lineWidth: 3,
};

interface SVGPoint { x: number; y: number }

interface SVGElement {
  id: string;
  type: "circle" | "rectangle" | "line" | "path";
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
  fillOpacity?: number;
  strokeOpacity?: number;
  rx?: number; // rectangle corner radius
  points?: SVGPoint[];
  d?: string;
}

type Tool = "select" | "circle" | "rectangle" | "line" | "path";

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
      const target = e.target as HTMLElement | null;
      const isEditable = !!target && (
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.tagName === "SELECT" ||
        target.isContentEditable
      );
      if (isEditable) return; // don't hijack keys while typing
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
      } else if (e.key === "p" || e.key === "P") {
        setActiveTool("path");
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
    <div className="h-screen w-screen flex">
      {/* Tool Dock - Left Side */}
      <div className="w-16 m-6 glass dock flex flex-col items-center py-3 space-y-2">
        <img src="/splatly_favicon.png" alt="Splatly" className="w-10 h-10 rounded-xl mb-2 select-none pointer-events-none" />
        <ToolButton
          icon={<IconSelect />}
          isActive={activeTool === "select"}
          onClick={() => setActiveTool("select")}
          tooltip="Select (V)"
        />
        <ToolButton
          icon={<IconCircle />}
          isActive={activeTool === "circle"}
          onClick={() => setActiveTool("circle")}
          tooltip="Circle (C)"
        />
        <ToolButton
          icon={<IconRect />}
          isActive={activeTool === "rectangle"}
          onClick={() => setActiveTool("rectangle")}
          tooltip="Rectangle (R)"
        />
        <ToolButton
          icon={<IconLine />}
          isActive={activeTool === "line"}
          onClick={() => setActiveTool("line")}
          tooltip="Line (L)"
        />
        <ToolButton
          icon={<IconPen />}
          isActive={activeTool === "path"}
          onClick={() => setActiveTool("path")}
          tooltip="Path (P)"
        />

        <div className="border-t border-white/40 dark:border-white/10 w-full mt-3 pt-3">
          <button
            onClick={exportSVG}
            className="tool-btn hover:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
            title="Export SVG"
          >
            <IconSave />
            <div className="absolute left-full ml-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
              Export SVG
            </div>
          </button>
        </div>
      </div>

      {/* Canvas - Center */}
      <div className="flex-1 m-6 relative">
        <div className="panel glass w-full h-full overflow-hidden p-2 relative">
          <SVGCanvas
            elements={elements}
            onElementsChange={setElements}
            selectedElement={selectedElement}
            onSelectedElementChange={setSelectedElement}
            activeTool={activeTool}
            viewBox={viewBox}
            onViewBoxChange={setViewBox}
            isSpacePressed={isSpacePressed}
            onActivateSelect={() => setActiveTool("select")}
            ref={svgRef}
          />
          {/* Floating Inspector over canvas */}
          {selectedElement && (
            <div className="absolute top-4 right-4 z-20">
              <FloatingInspector
                element={elements.find((el) => el.id === selectedElement)!}
                onUpdate={(updated) => {
                  setElements((prev) => prev.map((el) => el.id === updated.id ? updated : el));
                }}
                onClose={() => setSelectedElement(null)}
              />
            </div>
          )}
          {selectedElement && (
            <div className="absolute top-4 left-4 z-20">
              <FloatingActions
                selectedId={selectedElement}
                onDelete={() => {
                  setElements((prev) => prev.filter((el) => el.id !== selectedElement));
                  setSelectedElement(null);
                }}
                move={(direction) => {
                  const currentIndex = elements.findIndex(el => el.id === selectedElement);
                  if (currentIndex === -1) return;
                  let newElements = [...elements];
                  const element = newElements[currentIndex];
                  switch (direction) {
                    case 'toFront':
                      newElements.splice(currentIndex, 1);
                      newElements.push(element);
                      break;
                    case 'forward':
                      if (currentIndex < newElements.length - 1) {
                        [newElements[currentIndex], newElements[currentIndex + 1]] = [newElements[currentIndex + 1], newElements[currentIndex]];
                      }
                      break;
                    case 'backward':
                      if (currentIndex > 0) {
                        [newElements[currentIndex], newElements[currentIndex - 1]] = [newElements[currentIndex - 1], newElements[currentIndex]];
                      }
                      break;
                    case 'toBack':
                      newElements.splice(currentIndex, 1);
                      newElements.unshift(element);
                      break;
                  }
                  setElements(newElements);
                }}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function FloatingActions({
  selectedId,
  onDelete,
  move,
}: {
  selectedId: string;
  onDelete: () => void;
  move: (dir: 'toFront' | 'forward' | 'backward' | 'toBack') => void;
}) {
  return (
    <div className="glass rounded-xl p-2 flex gap-2 items-center">
      <div className="segmented">
        <button className="icon-btn" title="Bring to Front" onClick={() => move('toFront')}><IconToFront /></button>
        <button className="icon-btn" title="Bring Forward" onClick={() => move('forward')}><IconForward /></button>
        <button className="icon-btn" title="Send Backward" onClick={() => move('backward')}><IconBackward /></button>
        <button className="icon-btn" title="Send to Back" onClick={() => move('toBack')}><IconToBack /></button>
      </div>
      <button className="tool-btn hover:bg-red-500/10 text-red-600 dark:text-red-400" title="Delete" onClick={onDelete}>
        <IconTrash />
      </button>
    </div>
  );
}

interface ToolButtonProps {
  icon: React.ReactNode;
  isActive: boolean;
  onClick: () => void;
  tooltip: string;
}

function ToolButton({ icon, isActive, onClick, tooltip }: ToolButtonProps) {
  return (
    <button
      onClick={onClick}
      className={`tool-btn group ${isActive ? "is-active" : "hover:bg-white/40 dark:hover:bg-white/5"}`}
      title={tooltip}
    >
      {icon}
      <div className="absolute left-full ml-2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
        {tooltip}
      </div>
    </button>
  );
}

// Minimal inline SVG icons (inherit currentColor)
const IconSelect = () => (
  <svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
    <path d="M4 3l5.5 12 1.2-4.5 4.5-1.2L4 3z" />
  </svg>
);
const IconCircle = () => (
  <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
    <circle cx="10" cy="10" r="6" />
  </svg>
);
const IconRect = () => (
  <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
    <rect x="4" y="4" width="12" height="12" rx="2" />
  </svg>
);
const IconLine = () => (
  <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
    <line x1="4" y1="16" x2="16" y2="4" />
  </svg>
);
const IconPen = () => (
  <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
    <path d="M14.5 2.5l3 3L7 16H4v-3L14.5 2.5z" />
  </svg>
);
const IconSave = () => (
  <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
    <path d="M5 5h8v5H5z" fill="currentColor" opacity="0.2" />
    <path d="M4 4h10v12H6a2 2 0 0 1-2-2V4zM7 14h6" />
  </svg>
);
const IconToFront = () => (
  <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
    <path d="M6 12l4-4 4 4" />
    <path d="M6 8l4-4 4 4" />
  </svg>
);
const IconTrash = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
    <path d="M3 6h18" />
    <path d="M8 6V4h8v2" />
    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
    <path d="M10 11v6M14 11v6" />
  </svg>
);
const IconForward = () => (
  <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
    <path d="M6 12l4-4 4 4" />
  </svg>
);
const IconBackward = () => (
  <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
    <path d="M6 8l4 4 4-4" />
  </svg>
);
const IconToBack = () => (
  <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
    <path d="M6 8l4 4 4-4" />
    <path d="M6 12l4 4 4-4" />
  </svg>
);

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
  onActivateSelect: () => void;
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
      onActivateSelect,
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
    const [pathPoints, setPathPoints] = useState<SVGPoint[]>([]);

    // Compute a corner radius proportional to current rectangle size.
    // Scales with the smaller dimension, clamped for tasteful radii.
    const cornerRadiusFor = (w: number, h: number) => {
      const base = Math.min(w, h);
      if (!isFinite(base) || base <= 0) return 0;
      const r = Math.round(base * 0.12); // ~12% of the smaller side
      return Math.max(4, Math.min(32, r));
    };

    const screenToSVG = (clientX: number, clientY: number, rect: DOMRect) => {
      const x =
        ((clientX - rect.left) * viewBox.width) / rect.width + viewBox.x;
      const y =
        ((clientY - rect.top) * viewBox.height) / rect.height + viewBox.y;
      return { x, y };
    };

    // --- Path smoothing helpers ---
    const dist = (a: SVGPoint, b: SVGPoint) => Math.hypot(a.x - b.x, a.y - b.y);
    const rdp = (pts: SVGPoint[], eps: number): SVGPoint[] => {
      if (pts.length < 3) return pts.slice();
      const first = pts[0];
      const last = pts[pts.length - 1];
      let index = -1;
      let maxDist = 0;
      const lineDist = (p: SVGPoint) => {
        const A = last.y - first.y;
        const B = first.x - last.x;
        const C = last.x * first.y - first.x * last.y;
        return Math.abs(A * p.x + B * p.y + C) / Math.hypot(A, B);
      };
      for (let i = 1; i < pts.length - 1; i++) {
        const d = lineDist(pts[i]);
        if (d > maxDist) { maxDist = d; index = i; }
      }
      if (maxDist > eps && index !== -1) {
        const left = rdp(pts.slice(0, index + 1), eps);
        const right = rdp(pts.slice(index), eps);
        return left.slice(0, -1).concat(right);
      } else {
        return [first, last];
      }
    };

    const toBezierPath = (pts: SVGPoint[]): string => {
      if (pts.length < 2) return "";
      const p = pts.slice();
      const d: string[] = [];
      d.push(`M ${p[0].x} ${p[0].y}`);
      const tension = 0.5; // Catmull-Rom to Bezier tension
      for (let i = 0; i < p.length - 1; i++) {
        const p0 = p[i - 1] || p[i];
        const p1 = p[i];
        const p2 = p[i + 1];
        const p3 = p[i + 2] || p[i + 1];
        const c1x = p1.x + (p2.x - p0.x) * (tension / 6);
        const c1y = p1.y + (p2.y - p0.y) * (tension / 6);
        const c2x = p2.x - (p3.x - p1.x) * (tension / 6);
        const c2y = p2.y - (p3.y - p1.y) * (tension / 6);
        d.push(`C ${c1x} ${c1y} ${c2x} ${c2y} ${p2.x} ${p2.y}`);
      }
      return d.join(" ");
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
        if (activeTool === "path") {
          setPathPoints([svgPoint]);
        }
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
        if (activeTool === "path") {
          setPathPoints((prev) => {
            if (prev.length === 0 || dist(prev[prev.length - 1], svgPoint) > 2) {
              return [...prev, svgPoint];
            }
            return prev;
          });
        }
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
          } else if (element.type === "path" && element.points) {
            const deltaX = newX - element.x;
            const deltaY = newY - element.y;
            const moved = element.points.map(pt => ({ x: pt.x + deltaX, y: pt.y + deltaY }));
            const d = toBezierPath(moved);
            updatedElement.points = moved;
            updatedElement.d = d;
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

      if (activeTool === "path") {
        const simplified = rdp(pathPoints, 1.5);
        if (simplified.length < 2) { setIsDrawing(false); return; }
        const d = toBezierPath(simplified);
        const minX = Math.min(...simplified.map(p => p.x));
        const minY = Math.min(...simplified.map(p => p.y));
        const newPath: SVGElement = {
          id: `path-${Date.now()}`,
          type: "path",
          x: minX,
          y: minY,
          fill: "none",
          stroke: THEME.accentDark,
          strokeWidth: THEME.lineWidth,
          strokeOpacity: THEME.strokeAlpha,
          points: simplified,
          d,
        } as SVGElement;
        onElementsChange([...elements, newPath]);
        setIsDrawing(false);
        setPathPoints([]);
        setCurrentPoint({ x: 0, y: 0 });
        return;
      }

      const newElement: SVGElement = {
        id: `${activeTool}-${Date.now()}`,
        type: activeTool as any,
        x: startPoint.x,
        y: startPoint.y,
        fill: THEME.accent,
        stroke: THEME.accentDark,
        strokeWidth: activeTool === "line" ? THEME.lineWidth : THEME.strokeWidth,
        fillOpacity: activeTool === "line" ? 0 : THEME.fillAlpha,
        strokeOpacity: THEME.strokeAlpha,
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
          newElement.rx = Math.max(4, Math.min(32, Math.round(Math.min(newElement.width, newElement.height) * 0.12)));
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
      <div className="w-full h-full">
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
          {/* Grid Pattern and shared filters */}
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
                className="svg-grid-stroke"
                strokeWidth="1"
              />
            </pattern>
            <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="1" stdDeviation="1.5" floodOpacity="0.16" floodColor="#0b1020"/>
              <feDropShadow dx="0" dy="6" stdDeviation="6" floodOpacity="0.06" floodColor="#0b1020"/>
            </filter>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />

          {/* Render Preview Shape */}
          {isDrawing && (
            (() => {
              const previewProps = {
                fill: THEME.accent,
                stroke: THEME.accentDark,
                strokeWidth: THEME.strokeWidth,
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
                  const rx = cornerRadiusFor(width, height);
                  return (
                    <rect
                      x={x}
                      y={y}
                      width={width}
                      height={height}
                      rx={rx}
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
                      stroke={THEME.accentDark}
                      strokeWidth={THEME.lineWidth}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      fill="none"
                    />
                  );
                case "path": {
                  const simplified = rdp(pathPoints, 1.5);
                  if (simplified.length < 2) return null;
                  const d = toBezierPath(simplified);
                  return (
                    <path
                      d={d}
                      fill="none"
                      stroke={THEME.accentDark}
                      strokeWidth={THEME.lineWidth}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      opacity={0.8}
                    />
                  );
                }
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
                    fillOpacity={element.fillOpacity ?? 1}
                    stroke={element.stroke}
                    strokeOpacity={element.strokeOpacity ?? 1}
                    strokeWidth={element.strokeWidth}
                    filter="url(#softShadow)"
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
                        if (activeTool !== "select") onActivateSelect();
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
                    fillOpacity={element.fillOpacity ?? 1}
                    stroke={element.stroke}
                    strokeOpacity={element.strokeOpacity ?? 1}
                    strokeWidth={element.strokeWidth}
                    rx={element.rx ?? THEME.cornerRadius}
                    filter="url(#softShadow)"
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
                        if (activeTool !== "select") onActivateSelect();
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
                    strokeOpacity={element.strokeOpacity ?? 1}
                    strokeWidth={THEME.lineWidth}
                    strokeLinecap="round"
                    strokeLinejoin="round"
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
                        if (activeTool !== "select") onActivateSelect();
                      }
                    }}
                    className={`${activeTool === "select" ? "cursor-move" : "cursor-pointer"}`}
                  />
                );
              case "path":
                return (
                  <path
                    key={element.id}
                    d={element.d || ''}
                    fill="none"
                    stroke={element.stroke}
                    strokeOpacity={element.strokeOpacity ?? 1}
                    strokeWidth={element.strokeWidth}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    {...selectionProps}
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      if (activeTool === "select" && !isSpacePressed) {
                        onSelectedElementChange(element.id);
                        setIsDragging(true);
                        const rect = e.currentTarget.ownerSVGElement!.getBoundingClientRect();
                        const svgPt = screenToSVG(e.clientX, e.clientY, rect);
                        setDragOffset({ x: svgPt.x - element.x, y: svgPt.y - element.y });
                      }
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!isDragging) {
                        onSelectedElementChange(element.id);
                        if (activeTool !== "select") onActivateSelect();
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
        <h2 className="text-lg font-semibold mb-2 text-gray-900 dark:text-white">
          Properties
        </h2>
        <p className="text-gray-700 dark:text-gray-300">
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
        <div className="section">
          <div className="label-row mb-2">
            <label className="text-sm font-medium text-gray-800 dark:text-gray-200">Layer Order</label>
          </div>
          <div className="segmented">
            <button onClick={() => moveElement("toFront")} className="icon-btn" title="Bring to Front"><IconToFront /></button>
            <button onClick={() => moveElement("forward")} className="icon-btn" title="Bring Forward"><IconForward /></button>
            <button onClick={() => moveElement("backward")} className="icon-btn" title="Send Backward"><IconBackward /></button>
            <button onClick={() => moveElement("toBack")} className="icon-btn" title="Send to Back"><IconToBack /></button>
          </div>
        </div>

        <div className="section">
          <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
            Fill Color
          </label>
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="swatch" style={{ backgroundColor: selectedElement.fill }} title={selectedElement.fill} />
            <span className="text-[11px] font-mono text-gray-700 dark:text-gray-300">{selectedElement.fill}</span>
            <button
              onClick={() => navigator.clipboard.writeText(selectedElement.fill)}
              className="btn-ghost"
              title="Copy color"
            >
              📋
            </button>
          </div>
          <input
            type="text"
            value={selectedElement.fill}
            onChange={(e) => {
              const value = e.target.value;
              if (/^#([0-9A-F]{3}){1,2}$/i.test(value) || value === "") {
                updateProperty("fill", value);
              }
            }}
            className="field w-full text-sm font-mono"
            placeholder="#3b82f6"
          />
        </div>

        <div className="section">
          <label className="block text-sm font-medium mb-1 text-gray-700 dark:text-gray-300">
            Stroke Color
          </label>
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="swatch" style={{ backgroundColor: selectedElement.stroke }} title={selectedElement.stroke} />
            <span className="text-[11px] font-mono text-gray-700 dark:text-gray-300">{selectedElement.stroke}</span>
            <button
              onClick={() => navigator.clipboard.writeText(selectedElement.stroke)}
              className="btn-ghost"
              title="Copy color"
            >
              📋
            </button>
          </div>
          <input
            type="text"
            value={selectedElement.stroke}
            onChange={(e) => {
              const value = e.target.value;
              if (/^#([0-9A-F]{3}){1,2}$/i.test(value) || value === "") {
                updateProperty("stroke", value);
              }
            }}
            className="field w-full text-sm font-mono"
            placeholder="#000000"
          />
        </div>

        <div className="section">
          <div className="label-row mb-1">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Stroke Width</label>
            <span className="value-badge">{selectedElement.strokeWidth}px</span>
          </div>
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
              className="slider flex-1"
            />
            <div className="input-wrap w-20">
              <input
                type="number"
                min="0"
                max="50"
                value={selectedElement.strokeWidth}
                onChange={(e) =>
                  updateProperty("strokeWidth", parseInt(e.target.value) || 0)
                }
                className="field w-full text-sm text-center no-spin"
              />
              <span className="suffix">px</span>
            </div>
          </div>
        </div>

        <div className="section">
          <div className="label-row mb-1">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">X Position</label>
            <span className="value-badge">{Math.round(selectedElement.x)}px</span>
          </div>
          <div className="flex gap-2 items-center">
            <input
              type="range"
              min="-500"
              max="1500"
              step="5"
              value={selectedElement.x}
              onChange={(e) => updateProperty("x", parseInt(e.target.value))}
              className="slider flex-1"
            />
            <div className="input-wrap w-24">
              <input
                type="number"
                value={Math.round(selectedElement.x)}
                onChange={(e) => updateProperty("x", parseInt(e.target.value) || 0)}
                className="field w-full text-sm text-center no-spin"
              />
              <span className="suffix">px</span>
            </div>
          </div>
        </div>

        <div className="section">
          <div className="label-row mb-1">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Y Position</label>
            <span className="value-badge">{Math.round(selectedElement.y)}px</span>
          </div>
          <div className="flex gap-2 items-center">
            <input
              type="range"
              min="-300"
              max="900"
              step="5"
              value={selectedElement.y}
              onChange={(e) => updateProperty("y", parseInt(e.target.value))}
              className="slider flex-1"
            />
            <div className="input-wrap w-24">
              <input
                type="number"
                value={Math.round(selectedElement.y)}
                onChange={(e) => updateProperty("y", parseInt(e.target.value) || 0)}
                className="field w-full text-sm text-center no-spin"
              />
              <span className="suffix">px</span>
            </div>
          </div>
        </div>

        {selectedElement.type === "circle" && (
          <div className="section">
            <div className="label-row mb-1">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Radius</label>
              <span className="value-badge">{Math.round(selectedElement.radius || 0)}px</span>
            </div>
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
                className="slider flex-1"
              />
              <div className="input-wrap w-24">
                <input
                  type="number"
                  min="1"
                  value={Math.round(selectedElement.radius || 0)}
                  onChange={(e) =>
                    updateProperty("radius", parseInt(e.target.value) || 1)
                  }
                  className="field w-full text-sm text-center no-spin"
                />
                <span className="suffix">px</span>
              </div>
            </div>
          </div>
        )}

        {selectedElement.type === "rectangle" && (
          <>
            <div className="section">
              <div className="label-row mb-1">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Width</label>
                <span className="value-badge">{Math.round(selectedElement.width || 0)}px</span>
              </div>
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
                  className="slider flex-1"
                />
                <div className="input-wrap w-24">
                  <input
                    type="number"
                    min="1"
                    value={Math.round(selectedElement.width || 0)}
                    onChange={(e) =>
                      updateProperty("width", parseInt(e.target.value) || 1)
                    }
                    className="field w-full text-sm text-center no-spin"
                  />
                  <span className="suffix">px</span>
                </div>
              </div>
            </div>
            <div className="section">
              <div className="label-row mb-1">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Height</label>
                <span className="value-badge">{Math.round(selectedElement.height || 0)}px</span>
              </div>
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
                  className="slider flex-1"
                />
                <div className="input-wrap w-24">
                  <input
                    type="number"
                    min="1"
                    value={Math.round(selectedElement.height || 0)}
                    onChange={(e) =>
                      updateProperty("height", parseInt(e.target.value) || 1)
                    }
                    className="field w-full text-sm text-center no-spin"
                  />
                  <span className="suffix">px</span>
                </div>
              </div>
            </div>
          </>
        )}

        {selectedElement.type === "line" && (
          <>
            <div className="section">
              <div className="label-row mb-1">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">End X</label>
                <span className="value-badge">{Math.round(selectedElement.x2 || 0)}px</span>
              </div>
              <div className="flex gap-2 items-center">
                <input
                  type="range"
                  min="-500"
                  max="1500"
                  step="5"
                  value={selectedElement.x2 || 0}
                  onChange={(e) => updateProperty("x2", parseInt(e.target.value))}
                  className="slider flex-1"
                />
                <div className="input-wrap w-24">
                  <input
                    type="number"
                    value={Math.round(selectedElement.x2 || 0)}
                    onChange={(e) => updateProperty("x2", parseInt(e.target.value) || 0)}
                    className="field w-full text-sm text-center no-spin"
                  />
                  <span className="suffix">px</span>
                </div>
              </div>
            </div>
            <div className="section">
              <div className="label-row mb-1">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">End Y</label>
                <span className="value-badge">{Math.round(selectedElement.y2 || 0)}px</span>
              </div>
              <div className="flex gap-2 items-center">
                <input
                  type="range"
                  min="-300"
                  max="900"
                  step="5"
                  value={selectedElement.y2 || 0}
                  onChange={(e) => updateProperty("y2", parseInt(e.target.value))}
                  className="slider flex-1"
                />
                <div className="input-wrap w-24">
                  <input
                    type="number"
                    value={Math.round(selectedElement.y2 || 0)}
                    onChange={(e) => updateProperty("y2", parseInt(e.target.value) || 0)}
                    className="field w-full text-sm text-center no-spin"
                  />
                  <span className="suffix">px</span>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// Compact floating inspector for selected element
function FloatingInspector({
  element,
  onUpdate,
  onClose,
}: {
  element: SVGElement;
  onUpdate: (el: SVGElement) => void;
  onClose: () => void;
}) {
  const update = (key: keyof SVGElement, value: any) => onUpdate({ ...element, [key]: value });
  const [fillText, setFillText] = React.useState(element.fill);
  const [strokeText, setStrokeText] = React.useState(element.stroke);

  React.useEffect(() => {
    setFillText(element.fill);
    setStrokeText(element.stroke);
  }, [element.id, element.fill, element.stroke]);

  const isHex = (v: string) => /^#([0-9A-Fa-f]{3}){1,2}$/.test(v);
  const commitColor = (kind: "fill" | "stroke") => {
    const v = kind === "fill" ? fillText : strokeText;
    if (isHex(v)) {
      update(kind, v);
    } else {
      // Revert if invalid
      if (kind === "fill") setFillText(element.fill);
      else setStrokeText(element.stroke);
    }
  };
  return (
    <div className="glass rounded-xl shadow-xl p-3 w-[280px] text-sm">
      <div className="flex items-center justify-between mb-2">
        <div className="font-medium capitalize text-gray-800 dark:text-gray-100">{element.type}</div>
        <button className="btn-ghost h-8 w-8 rounded-md" onClick={onClose} title="Close">×</button>
      </div>
      <div className="space-y-3">
        <div>
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-gray-600 dark:text-gray-300">Fill</span>
            <div className="flex items-center gap-2">
              <div className="swatch" style={{ backgroundColor: element.fill }} />
            </div>
          </div>
          <input
            type="text"
            value={fillText}
            onChange={(e) => setFillText(e.target.value)}
            onBlur={() => commitColor("fill")}
            onKeyDown={(e) => {
              if (e.key === "Enter") commitColor("fill");
              if (e.key === "Escape") setFillText(element.fill);
            }}
            className="field w-full text-xs font-mono"
            placeholder="#000000"
          />
          <div className="mt-2 flex items-center gap-2">
            <span className="text-xs w-24 text-gray-600 dark:text-gray-300">Fill Opacity</span>
            <div className="input-wrap w-20">
              <input
                type="number"
                min={0}
                max={100}
                value={Math.round((element.fillOpacity ?? 1) * 100)}
                onChange={(e) => update("fillOpacity", Math.min(100, Math.max(0, parseInt(e.target.value) || 0)) / 100)}
                className="field w-full text-xs text-center no-spin"
              />
              <span className="suffix">%</span>
            </div>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={Math.round((element.fillOpacity ?? 1) * 100)}
            onChange={(e) => update("fillOpacity", parseInt(e.target.value) / 100)}
            className="slider w-full mt-1"
          />
        </div>
        <div>
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-gray-600 dark:text-gray-300">Stroke</span>
            <div className="swatch" style={{ backgroundColor: element.stroke }} />
          </div>
          <input
            type="text"
            value={strokeText}
            onChange={(e) => setStrokeText(e.target.value)}
            onBlur={() => commitColor("stroke")}
            onKeyDown={(e) => {
              if (e.key === "Enter") commitColor("stroke");
              if (e.key === "Escape") setStrokeText(element.stroke);
            }}
            className="field w-full text-xs font-mono"
            placeholder="#1e40af"
          />
          <div className="mt-2 flex items-center gap-2">
            <span className="text-xs w-24 text-gray-600 dark:text-gray-300">Stroke Opacity</span>
            <div className="input-wrap w-20">
              <input
                type="number"
                min={0}
                max={100}
                value={Math.round((element.strokeOpacity ?? 1) * 100)}
                onChange={(e) => update("strokeOpacity", Math.min(100, Math.max(0, parseInt(e.target.value) || 0)) / 100)}
                className="field w-full text-xs text-center no-spin"
              />
              <span className="suffix">%</span>
            </div>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={Math.round((element.strokeOpacity ?? 1) * 100)}
            onChange={(e) => update("strokeOpacity", parseInt(e.target.value) / 100)}
            className="slider w-full mt-1"
          />
        </div>
        <div>
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-gray-600 dark:text-gray-300">Stroke Width</span>
            <div className="input-wrap w-20">
              <input
                type="number"
                min={0}
                max={50}
                value={element.strokeWidth}
                onChange={(e) => update("strokeWidth", parseInt(e.target.value) || 0)}
                className="field w-full text-xs text-center no-spin"
              />
              <span className="suffix">px</span>
            </div>
          </div>
          <input
            type="range"
            min={0}
            max={20}
            step={1}
            value={element.strokeWidth}
            onChange={(e) => update("strokeWidth", parseInt(e.target.value))}
            className="slider w-full"
          />
        </div>
        {element.type === "circle" && (
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-gray-600 dark:text-gray-300">Radius</span>
              <div className="input-wrap w-24">
                <input
                  type="number"
                  min={1}
                  value={Math.round(element.radius || 0)}
                  onChange={(e) => update("radius", parseInt(e.target.value) || 1)}
                  className="field w-full text-xs text-center no-spin"
                />
                <span className="suffix">px</span>
              </div>
            </div>
            <input
              type="range"
              min={1}
              max={200}
              step={1}
              value={element.radius || 0}
              onChange={(e) => update("radius", parseInt(e.target.value))}
              className="slider w-full"
            />
          </div>
        )}
        {element.type === "rectangle" && (
          <div className="grid grid-cols-2 gap-2">
            <div>
              <div className="text-xs mb-1 text-gray-600 dark:text-gray-300">W</div>
              <div className="input-wrap w-full">
                <input
                  type="number"
                  min={1}
                  value={Math.round(element.width || 0)}
                  onChange={(e) => update("width", parseInt(e.target.value) || 1)}
                  className="field w-full text-xs text-center no-spin"
                />
                <span className="suffix">px</span>
              </div>
            </div>
            <div>
              <div className="text-xs mb-1 text-gray-600 dark:text-gray-300">H</div>
              <div className="input-wrap w-full">
                <input
                  type="number"
                  min={1}
                  value={Math.round(element.height || 0)}
                  onChange={(e) => update("height", parseInt(e.target.value) || 1)}
                  className="field w-full text-xs text-center no-spin"
                />
                <span className="suffix">px</span>
              </div>
            </div>
            <div className="col-span-2">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-gray-600 dark:text-gray-300">Corner Radius</span>
                <div className="input-wrap w-24">
                  <input
                    type="number"
                    min={0}
                    value={Math.round(element.rx ?? 0)}
                    onChange={(e) => update("rx", Math.max(0, parseInt(e.target.value) || 0))}
                    className="field w-full text-xs text-center no-spin"
                  />
                  <span className="suffix">px</span>
                </div>
              </div>
              <input
                type="range"
                min={0}
                max={64}
                step={1}
                value={Math.round(element.rx ?? 0)}
                onChange={(e) => update("rx", parseInt(e.target.value))}
                className="slider w-full"
              />
            </div>
          </div>
        )}
        {element.type === "line" && (
          <div className="grid grid-cols-2 gap-2">
            <div>
              <div className="text-xs mb-1 text-gray-600 dark:text-gray-300">X2</div>
              <div className="input-wrap w-full">
                <input
                  type="number"
                  value={Math.round(element.x2 || 0)}
                  onChange={(e) => update("x2", parseInt(e.target.value) || 0)}
                  className="field w-full text-xs text-center no-spin"
                />
                <span className="suffix">px</span>
              </div>
            </div>
            <div>
              <div className="text-xs mb-1 text-gray-600 dark:text-gray-300">Y2</div>
              <div className="input-wrap w-full">
                <input
                  type="number"
                  value={Math.round(element.y2 || 0)}
                  onChange={(e) => update("y2", parseInt(e.target.value) || 0)}
                  className="field w-full text-xs text-center no-spin"
                />
                <span className="suffix">px</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
