import React, { useEffect, useRef, useState, useCallback, useMemo } from "react";
import rough from "roughjs";
import { ToolbarShapes } from "../lib/constants";
import { ShapeStruct, shapeType } from "../types";
import { v4 as uuidv4 } from "uuid";
import { ZoomIn, ZoomOut } from "lucide-react";
import Sidebar, { TextStyleOptions } from "../components/Sidebar";

// Create a persistent RoughGenerator instance outside component
const roughGenerator = rough.generator();

// Default text style options
const defaultTextOptions: TextStyleOptions = {
  fontSize: 16,
  fontFamily: 'Arial, sans-serif',
  fontColor: '#000000',
  isBold: false,
  isItalic: false
};

const Board = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const roughCanvasRef = useRef<ReturnType<typeof rough.canvas> | null>(null);
  const [zoom, setZoom] = useState(1);
  const containerRef = useRef<HTMLDivElement>(null);
  
  const [pickedShape, setPickedShape] = useState<shapeType>("rectangle");
  const [shapes, setShapes] = useState<ShapeStruct[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [initCords, setInitCords] = useState({ x1: 0, y1: 0 });
  const [tempShape, setTempShape] = useState<ShapeStruct | null>(null);
  const [isWritingText, setIsWritingText] = useState(false);
  const [textPosition, setTextPosition] = useState<{ x: number; y: number } | null>(null);
  const [selectedShape, setSelectedShape] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStartPos, setDragStartPos] = useState({ x: 0, y: 0 });
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [draggedShape, setDraggedShape] = useState<ShapeStruct | null>(null);
  
  // New state for rotation and resizing
  const [isRotating, setIsRotating] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [resizeHandle, setResizeHandle] = useState<string | null>(null);
  const [initialSize, setInitialSize] = useState({ width: 0, height: 0 });
  
  // Sidebar state
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [textOptions, setTextOptions] = useState<TextStyleOptions>(defaultTextOptions);

  // Get the currently selected shape
  const selectedShapeObject = useMemo(() => {
    if (!selectedShape) return null;
    return shapes.find(shape => shape.id === selectedShape) || null;
  }, [selectedShape, shapes]);

  // Check if the selected shape is a text element
  const isTextSelected = useMemo(() => {
    return selectedShapeObject?.type === 'text';
  }, [selectedShapeObject]);

  // Effect to show sidebar toggle initially
  useEffect(() => {
    // Show sidebar briefly after 1 second so users know it exists, then hide it
    const timer = setTimeout(() => {
      setIsSidebarOpen(true);
      const hideTimer = setTimeout(() => {
        setIsSidebarOpen(false);
      }, 1500);
      return () => clearTimeout(hideTimer);
    }, 1000);
    return () => clearTimeout(timer);
  }, []);

  // Update text options when a new text shape is selected
  useEffect(() => {
    if (isTextSelected && selectedShapeObject) {
      setTextOptions({
        fontSize: selectedShapeObject.fontSize ?? defaultTextOptions.fontSize,
        fontFamily: selectedShapeObject.fontFamily ?? defaultTextOptions.fontFamily,
        fontColor: selectedShapeObject.fontColor ?? defaultTextOptions.fontColor,
        isBold: selectedShapeObject.isBold ?? defaultTextOptions.isBold,
        isItalic: selectedShapeObject.isItalic ?? defaultTextOptions.isItalic
      });
      
      // Open sidebar when text is selected
      if (!isSidebarOpen) {
        setIsSidebarOpen(true);
      }
    }
  }, [isTextSelected, selectedShapeObject, isSidebarOpen]);

  // Update text styling for the selected shape
  const handleTextOptionsChange = (options: Partial<TextStyleOptions>) => {
    // Update local state
    setTextOptions(prev => ({ ...prev, ...options }));
    
    // Update the shape in the shapes array
    if (selectedShape) {
      setShapes(prevShapes => 
        prevShapes.map(shape => {
          if (shape.id === selectedShape && shape.type === 'text') {
            return { ...shape, ...options };
          }
          return shape;
        })
      );
    }
  };

  // Initialize canvas context and set initial size
  useEffect(() => {
    const canvasElement = canvasRef.current;
    if (!canvasElement) return;

    ctxRef.current = canvasElement.getContext("2d");
    roughCanvasRef.current = rough.canvas(canvasElement);
    
    // Set canvas to full window size
    const updateCanvasSize = () => {
      if (canvasElement && containerRef.current) {
        const container = containerRef.current;
        canvasElement.width = container.clientWidth;
        canvasElement.height = container.clientHeight;
        renderCanvas(); // Re-render after resize
      }
    };
    
    updateCanvasSize();
    window.addEventListener('resize', updateCanvasSize);
    
    return () => {
      window.removeEventListener('resize', updateCanvasSize);
    };
  }, []);

  // Helper function to get canvas coordinates from mouse event (adjusted for zoom)
  const getCanvasCoordinates = (event: MouseEvent | React.MouseEvent, canvas: HTMLCanvasElement) => {
    const rect = canvas.getBoundingClientRect();
    return { 
      x: (event.clientX - rect.left) / zoom, 
      y: (event.clientY - rect.top) / zoom 
    };
  };

  // Handle zoom in and out
  const handleZoomIn = () => {
    setZoom(prevZoom => Math.min(prevZoom + 0.1, 3)); // Limit max zoom to 3x
  };

  const handleZoomOut = () => {
    setZoom(prevZoom => Math.max(prevZoom - 0.1, 0.5)); // Limit min zoom to 0.5x
  };

  // Pre-generate rough.js elements for all shapes (memoized)
  const shapeElements = useMemo(() => {
    return shapes.map(shape => {
      // Skip the shape currently being dragged
      if (isDragging && draggedShape && shape.id === draggedShape.id) {
        return { roughElement: null, shape };
      }
      
      const isSelected = shape.id === selectedShape;
      const options = isSelected ? { strokeWidth: 2, stroke: '#0000ff' } : undefined;
      
      switch (shape.type) {
        case "rectangle":
          return {
            roughElement: roughGenerator.rectangle(
              shape.x, 
              shape.y, 
              shape.width ?? 80, 
              shape.height ?? 90, 
              options
            ),
            shape
          };
        case "circle":
          return {
            roughElement: roughGenerator.circle(
              shape.x, 
              shape.y, 
              shape.radius ? shape.radius * 2 : 80,
              options
            ),
            shape
          };
        case "line":
          return {
            roughElement: roughGenerator.line(
              shape.x, 
              shape.y, 
              shape.x2 ?? shape.x, 
              shape.y2 ?? shape.y,
              options
            ),
            shape
          };
        default:
          return { roughElement: null, shape };
      }
    });
  }, [shapes, selectedShape, isDragging, draggedShape]);

  // Generate element for the shape being dragged (separate from other shapes)
  const draggedShapeElement = useMemo(() => {
    if (!isDragging || !draggedShape) return null;
    
    const options = { strokeWidth: 2, stroke: '#0000ff' };
    
    switch (draggedShape.type) {
      case "rectangle":
        return roughGenerator.rectangle(
          draggedShape.x + dragOffset.x, 
          draggedShape.y + dragOffset.y, 
          draggedShape.width ?? 80, 
          draggedShape.height ?? 90, 
          options
        );
      case "circle":
        return roughGenerator.circle(
          draggedShape.x + dragOffset.x, 
          draggedShape.y + dragOffset.y, 
          draggedShape.radius ? draggedShape.radius * 2 : 80,
          options
        );
      case "line":
        return roughGenerator.line(
          draggedShape.x + dragOffset.x, 
          draggedShape.y + dragOffset.y, 
          (draggedShape.x2 ?? draggedShape.x) + dragOffset.x, 
          (draggedShape.y2 ?? draggedShape.y) + dragOffset.y,
          options
        );
      default:
        return null;
    }
  }, [draggedShape, dragOffset, isDragging]);

  // Helper function to create a temporary shape based on mouse coordinates
  const createTempShape = (type: shapeType, x1: number, y1: number, x2: number, y2: number): ShapeStruct => {
    const width = x2 - x1;
    const height = y2 - y1;
    
    switch (type) {
      case "rectangle":
        return { id: "temp", type, x: x1, y: y1, width, height };
      case "circle":
        return { id: "temp", type, x: x1, y: y1, radius: Math.max(Math.abs(width), Math.abs(height)) / 2 };
      case "line":
        return { id: "temp", type, x: x1, y: y1, x2, y2 };
      default:
        return { id: "temp", type: "rectangle", x: x1, y: y1, width, height };
    }
  };

  // Generate rough element for temporary shape
  const tempShapeElement = useMemo(() => {
    if (!tempShape) return null;
    
    switch (tempShape.type) {
      case "rectangle":
        return roughGenerator.rectangle(
          tempShape.x, 
          tempShape.y, 
          tempShape.width ?? 80, 
          tempShape.height ?? 90
        );
      case "circle":
        return roughGenerator.circle(
          tempShape.x, 
          tempShape.y,
          tempShape.radius ? tempShape.radius * 2 : 80
        );
      case "line":
        return roughGenerator.line(
          tempShape.x, 
          tempShape.y, 
          tempShape.x2 ?? tempShape.x, 
          tempShape.y2 ?? tempShape.y
        );
      default:
        return null;
    }
  }, [tempShape]);

  // Helper function to check if point is inside shape
  const isPointInShape = (x: number, y: number, shape: ShapeStruct): boolean => {
    switch (shape.type) {
      case "rectangle": {
        const width = shape.width ?? 80;
        const height = shape.height ?? 90;
        return x >= shape.x && x <= shape.x + width && y >= shape.y && y <= shape.y + height;
      }
      case "circle": {
        const radius = shape.radius ?? 40;
        const dx = x - shape.x;
        const dy = y - shape.y;
        return dx * dx + dy * dy <= radius * radius;
      }
      case "line": {
        const x2 = shape.x2 ?? shape.x;
        const y2 = shape.y2 ?? shape.y;
        // Calculate distance from point to line
        const A = x - shape.x;
        const B = y - shape.y;
        const C = x2 - shape.x;
        const D = y2 - shape.y;
        
        const dot = A * C + B * D;
        const lenSq = C * C + D * D;
        let param = -1;
        
        if (lenSq !== 0) param = dot / lenSq;
        
        let xx, yy;
        
        if (param < 0) {
          xx = shape.x;
          yy = shape.y;
        } else if (param > 1) {
          xx = x2;
          yy = y2;
        } else {
          xx = shape.x + param * C;
          yy = shape.y + param * D;
        }
        
        const dx = x - xx;
        const dy = y - yy;
        
        // Consider the line has some thickness (5 pixels)
        return Math.sqrt(dx * dx + dy * dy) < 5;
      }
      case "text": {
        // Simple hit detection for text (consider it a small rectangle)
        const fontSize = shape.fontSize ?? 16;
        const width = (shape.text?.length ?? 0) * fontSize * 0.6; // Estimate text width
        return x >= shape.x - 5 && x <= shape.x + width && y >= shape.y - fontSize && y <= shape.y + 5;
      }
      default:
        return false;
    }
  };

  // Find shape at given point
  const getShapeAtPoint = (x: number, y: number): ShapeStruct | null => {
    // Search in reverse order to select shapes drawn later first (top-most)
    for (let i = shapes.length - 1; i >= 0; i--) {
      if (isPointInShape(x, y, shapes[i])) {
        return shapes[i];
      }
    }
    return null;
  };

  // Create a font string from text options
  const getFontString = (shape: ShapeStruct): string => {
    const fontSize = shape.fontSize ?? 16;
    const fontFamily = shape.fontFamily ?? 'Arial, sans-serif';
    let fontString = `${fontSize}px ${fontFamily}`;
    
    if (shape.isBold) {
      fontString = `bold ${fontString}`;
    }
    
    if (shape.isItalic) {
      fontString = `italic ${fontString}`;
    }
    
    return fontString;
  };

  // Render shapes on the canvas
  const renderCanvas = useCallback(() => {
    const ctx = ctxRef.current;
    const roughCanvas = roughCanvasRef.current;
    if (!ctx || !roughCanvas || !canvasRef.current) return;

    // Clear the canvas
    ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    
    // Apply zoom transformation
    ctx.save();
    ctx.scale(zoom, zoom);
    
    // Render all pre-generated shape elements
    shapeElements.forEach(({ roughElement, shape }) => {
      ctx.save();
      
      // Apply rotation if shape has it
      if (shape.rotation && (shape.type === 'rectangle' || shape.type === 'text')) {
        const width = shape.width ?? 80;
        const height = shape.type === 'text' 
          ? ((shape.fontSize ?? 16) + 10) 
          : (shape.height ?? 90);
          
        // Calculate center if not provided
        const centerX = shape.originX ?? (shape.x + width / 2);
        const centerY = shape.originY ?? (shape.y + height / 2);
        
        // Translate, rotate, then translate back
        ctx.translate(centerX, centerY);
        ctx.rotate((shape.rotation * Math.PI) / 180);
        ctx.translate(-centerX, -centerY);
      }
      
      if (roughElement) {
        roughCanvas.draw(roughElement);
      }
      
      // Render text shapes manually with the 2D context
      if (shape.type === "text" && shape.text) {
        // Skip text being dragged - it will be drawn separately
        if (isDragging && draggedShape && shape.id === draggedShape.id) {
          ctx.restore();
          return;
        }
        
        // Text has its own rendering logic
        ctx.font = getFontString(shape);
        ctx.fillStyle = shape.fontColor ?? '#000000';
        ctx.fillText(shape.text, shape.x, shape.y);
        
        // Highlight text if selected
        if (shape.id === selectedShape) {
          const fontSize = shape.fontSize ?? 16;
          const width = shape.text.length * fontSize * 0.6; // Estimate text width
          
          // Draw selection rectangle
          ctx.strokeStyle = '#0000ff';
          ctx.strokeRect(shape.x - 5, shape.y - fontSize, width + 10, fontSize + 10);
          
          // Draw resize handles for selected text
          drawResizeHandles(ctx, shape);
        }
      }
      
      // Draw selection rect for non-text selected shapes
      if (shape.id === selectedShape && shape.type !== 'text') {
        drawSelectionForShape(ctx, shape);
      }
      
      ctx.restore();
    });

    // Draw the dragged shape
    if (draggedShapeElement) {
      ctx.save();
      
      // Apply rotation for dragged shape if it has it
      if (draggedShape?.rotation) {
        const width = draggedShape.width ?? 80;
        const height = draggedShape.type === 'text' 
          ? ((draggedShape.fontSize ?? 16) + 10) 
          : (draggedShape.height ?? 90);
          
        // Calculate center
        const centerX = (draggedShape.originX ?? (draggedShape.x + width / 2)) + dragOffset.x;
        const centerY = (draggedShape.originY ?? (draggedShape.y + height / 2)) + dragOffset.y;
        
        // Translate, rotate, then translate back
        ctx.translate(centerX, centerY);
        ctx.rotate((draggedShape.rotation * Math.PI) / 180);
        ctx.translate(-centerX, -centerY);
      }
      
      roughCanvas.draw(draggedShapeElement);
      
      // Draw text if dragging a text shape
      if (draggedShape && draggedShape.type === "text" && draggedShape.text) {
        const fontSize = draggedShape.fontSize ?? 16;
        const width = draggedShape.text.length * fontSize * 0.6;
        
        // Draw the text
        ctx.font = getFontString(draggedShape);
        ctx.fillStyle = draggedShape.fontColor ?? '#000000';
        ctx.fillText(
          draggedShape.text, 
          draggedShape.x + dragOffset.x, 
          draggedShape.y + dragOffset.y
        );
        
        // Draw selection outline
        ctx.strokeStyle = '#0000ff';
        ctx.strokeRect(
          draggedShape.x + dragOffset.x - 5, 
          draggedShape.y + dragOffset.y - fontSize, 
          width + 10, 
          fontSize + 10
        );
      }
      
      ctx.restore();
    }

    // Draw the temporary shape
    if (tempShapeElement) {
      roughCanvas.draw(tempShapeElement);
    }
    
    // Restore transformation
    ctx.restore();
  }, [shapeElements, tempShapeElement, selectedShape, draggedShapeElement, draggedShape, dragOffset, isDragging, zoom]);

  // Helper function to draw selection and handles for shapes
  const drawSelectionForShape = (ctx: CanvasRenderingContext2D, shape: ShapeStruct) => {
    if (shape.type === 'rectangle') {
      const width = shape.width ?? 80;
      const height = shape.height ?? 90;
      
      // Draw selection rectangle
      ctx.strokeStyle = '#0000ff';
      ctx.strokeRect(shape.x, shape.y, width, height);
      
      // Draw resize handles
      drawResizeHandles(ctx, shape);
      
      // Draw rotation handle
      ctx.fillStyle = '#0000ff';
      ctx.beginPath();
      ctx.arc(shape.x + width/2, shape.y - 20, 5, 0, Math.PI * 2);
      ctx.fill();
      
      // Draw line to rotation handle
      ctx.beginPath();
      ctx.moveTo(shape.x + width/2, shape.y);
      ctx.lineTo(shape.x + width/2, shape.y - 20);
      ctx.stroke();
    } else if (shape.type === 'circle') {
      const radius = shape.radius ?? 40;
      
      // Draw selection circle
      ctx.strokeStyle = '#0000ff';
      ctx.beginPath();
      ctx.arc(shape.x, shape.y, radius, 0, Math.PI * 2);
      ctx.stroke();
      
      // Draw resize handles at cardinal points
      ctx.fillStyle = '#0000ff';
      // Top
      ctx.beginPath();
      ctx.arc(shape.x, shape.y - radius, 4, 0, Math.PI * 2);
      ctx.fill();
      // Right
      ctx.beginPath();
      ctx.arc(shape.x + radius, shape.y, 4, 0, Math.PI * 2);
      ctx.fill();
      // Bottom
      ctx.beginPath();
      ctx.arc(shape.x, shape.y + radius, 4, 0, Math.PI * 2);
      ctx.fill();
      // Left
      ctx.beginPath();
      ctx.arc(shape.x - radius, shape.y, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (shape.type === 'line') {
      const x2 = shape.x2 ?? shape.x;
      const y2 = shape.y2 ?? shape.y;
      
      // Draw selection line
      ctx.strokeStyle = '#0000ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(shape.x, shape.y);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      
      // Draw endpoint handles
      ctx.fillStyle = '#0000ff';
      ctx.beginPath();
      ctx.arc(shape.x, shape.y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x2, y2, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  
  // Helper function to draw resize handles
  const drawResizeHandles = (ctx: CanvasRenderingContext2D, shape: ShapeStruct) => {
    if (shape.type !== 'rectangle' && shape.type !== 'text') return;
    
    const width = shape.width ?? 80;
    const height = shape.type === 'text' 
      ? ((shape.fontSize ?? 16) + 10) 
      : (shape.height ?? 90);
    
    // Draw handles - make them larger and more visible
    ctx.fillStyle = '#0000ff';
    const handleSize = 5; // Slightly larger handles
    
    // Top left
    ctx.beginPath();
    ctx.arc(shape.x, shape.y, handleSize, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    
    // Top center
    ctx.beginPath();
    ctx.arc(shape.x + width/2, shape.y, handleSize, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    
    // Top right
    ctx.beginPath();
    ctx.arc(shape.x + width, shape.y, handleSize, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    
    // Middle right
    ctx.beginPath();
    ctx.arc(shape.x + width, shape.y + height/2, handleSize, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    
    // Bottom right
    ctx.beginPath();
    ctx.arc(shape.x + width, shape.y + height, handleSize, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    
    // Bottom center
    ctx.beginPath();
    ctx.arc(shape.x + width/2, shape.y + height, handleSize, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    
    // Bottom left
    ctx.beginPath();
    ctx.arc(shape.x, shape.y + height, handleSize, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    
    // Middle left
    ctx.beginPath();
    ctx.arc(shape.x, shape.y + height/2, handleSize, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    
    // Rotation handle (only for rectangle)
    if (shape.type === 'rectangle') {
      ctx.beginPath();
      ctx.arc(shape.x + width/2, shape.y - 20, handleSize, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      
      // Draw line to rotation handle
      ctx.beginPath();
      ctx.moveTo(shape.x + width/2, shape.y);
      ctx.lineTo(shape.x + width/2, shape.y - 20);
      ctx.stroke();
    }
  };

  // Update canvas when shapes or temp shape change
  useEffect(() => {
    renderCanvas();
  }, [renderCanvas]);

  // Utility function to constrain a position within canvas bounds
  const constrainPosition = (x: number, y: number): { x: number, y: number } => {
    const canvas = canvasRef.current;
    if (!canvas) return { x, y };
    
    // Add some padding to avoid shapes being positioned exactly at edge
    const padding = 5;
    const maxX = canvas.width / zoom - padding;
    const maxY = canvas.height / zoom - padding;
    
    return {
      x: Math.max(padding, Math.min(x, maxX)),
      y: Math.max(padding, Math.min(y, maxY))
    };
  };

  // Utility function to resize a shape
  const resizeShape = (shape: ShapeStruct, handle: string, dx: number, dy: number) => {
    if (!shape) return shape;
    
    // Get initial dimensions based on shape type
    let initialWidth = 0;
    let initialHeight = 0;
    
    if (shape.type === 'rectangle' || shape.type === 'text') {
      initialWidth = initialSize.width;
      initialHeight = initialSize.height;
      
      let newWidth = initialWidth;
      let newHeight = initialHeight;
      let newX = shape.x;
      let newY = shape.y;
      
      // Calculate position changes with constraints
      switch (handle) {
        case 'br': // Bottom right - resize width and height
          newWidth = Math.max(10, initialWidth + dx);
          newHeight = Math.max(10, initialHeight + dy);
          break;
          
        case 'tr': // Top right - resize width and move/resize height
          newWidth = Math.max(10, initialWidth + dx);
          newHeight = Math.max(10, initialHeight - dy);
          // Constrain Y position change to prevent going above original height
          if (newHeight > 0) {
            newY = shape.y + dy;
          } else {
            newY = shape.y + initialHeight - 10; // Minimum height
            newHeight = 10;
          }
          break;
          
        case 'bl': // Bottom left - move/resize width and resize height
          newWidth = Math.max(10, initialWidth - dx);
          // Constrain X position change to prevent going beyond original width
          if (newWidth > 0) {
            newX = shape.x + dx;
          } else {
            newX = shape.x + initialWidth - 10; // Minimum width
            newWidth = 10;
          }
          newHeight = Math.max(10, initialHeight + dy);
          break;
          
        case 'tl': // Top left - move/resize width and move/resize height
          newWidth = Math.max(10, initialWidth - dx);
          newHeight = Math.max(10, initialHeight - dy);
          
          // Constrain X position change
          if (newWidth > 0) {
            newX = shape.x + dx;
          } else {
            newX = shape.x + initialWidth - 10; // Minimum width
            newWidth = 10;
          }
          
          // Constrain Y position change
          if (newHeight > 0) {
            newY = shape.y + dy;
          } else {
            newY = shape.y + initialHeight - 10; // Minimum height
            newHeight = 10;
          }
          break;
          
        case 'mr': // Middle right - resize width only
          newWidth = Math.max(10, initialWidth + dx);
          break;
          
        case 'ml': // Middle left - move/resize width
          newWidth = Math.max(10, initialWidth - dx);
          // Constrain X position change
          if (newWidth > 0) {
            newX = shape.x + dx;
          } else {
            newX = shape.x + initialWidth - 10; // Minimum width
            newWidth = 10;
          }
          break;
          
        case 'tc': // Top center - move/resize height
          newHeight = Math.max(10, initialHeight - dy);
          // Constrain Y position change
          if (newHeight > 0) {
            newY = shape.y + dy;
          } else {
            newY = shape.y + initialHeight - 10; // Minimum height
            newHeight = 10;
          }
          break;
          
        case 'bc': // Bottom center - resize height only
          newHeight = Math.max(10, initialHeight + dy);
          break;
      }
      
      // Apply additional position constraints to keep shape within canvas
      const constrainedPos = constrainPosition(newX, newY);
      newX = constrainedPos.x;
      newY = constrainedPos.y;
      
      // If we hit the top or left boundary, adjust the width/height accordingly
      if (newX > shape.x && handle.includes('l')) {
        newWidth = Math.max(10, initialWidth - (newX - shape.x - dx));
      }
      
      if (newY > shape.y && handle.includes('t')) {
        newHeight = Math.max(10, initialHeight - (newY - shape.y - dy));
      }
      
      console.log('After constraints:', { newX, newY, newWidth, newHeight });
      
      return {
        ...shape,
        x: newX,
        y: newY,
        width: newWidth,
        height: newHeight
      };
    } else if (shape.type === 'circle') {
      // For circle, calculate new radius based on distance from center
      const distX = dx + (handle === 'mr' ? initialSize.width/2 : (handle === 'ml' ? -initialSize.width/2 : 0));
      const distY = dy + (handle === 'bc' ? initialSize.height/2 : (handle === 'tc' ? -initialSize.height/2 : 0));
      
      const newRadius = Math.max(10, Math.sqrt(distX * distX + distY * distY));
      
      return {
        ...shape,
        radius: newRadius
      };
    } else if (shape.type === 'line') {
      // Apply position constraints for line endpoints too
      let newPos = { x: 0, y: 0 };
      
      if (handle === 'start') {
        newPos = constrainPosition(dragStartPos.x + dx, dragStartPos.y + dy);
        return {
          ...shape,
          x: newPos.x,
          y: newPos.y
        };
      } else if (handle === 'end') {
        newPos = constrainPosition(dragStartPos.x + dx, dragStartPos.y + dy);
        return {
          ...shape,
          x2: newPos.x,
          y2: newPos.y
        };
      }
    }
    
    return shape;
  };

  // Function to calculate angle between two points
  const calculateAngle = useCallback((cx: number, cy: number, px: number, py: number) => {
    return Math.atan2(py - cy, px - cx) * (180 / Math.PI);
  }, []);

  // Mouse event handlers
  useEffect(() => {
    const canvasElement = canvasRef.current;
    if (!canvasElement) return;

    const handleMouseDown = (event: MouseEvent) => {
      if (isWritingText) return;
      
      const { x, y } = getCanvasCoordinates(event, canvasElement);
      
      // First check if there's a selected shape and we're clicking on a handle
      if (selectedShape) {
        const selectedShapeObj = shapes.find(shape => shape.id === selectedShape);
        if (selectedShapeObj) {
          // Check for resize handles
          const handle = getResizeHandleAtPoint(x, y, selectedShapeObj);
          console.log('Mouse down on shape, checking for handles:', handle);
          if (handle) {
            if (handle === 'rotate') {
              // Start rotation
              console.log('Starting rotation');
              setIsRotating(true);
              setDragStartPos({ x, y });
              return;
            } else {
              // Start resizing
              console.log('Starting resize with handle:', handle);
              setIsResizing(true);
              setResizeHandle(handle);
              
              // For line endpoints, save the actual endpoint position
              if (selectedShapeObj.type === 'line' && handle === 'start') {
                setDragStartPos({ x: selectedShapeObj.x, y: selectedShapeObj.y });
              } else if (selectedShapeObj.type === 'line' && handle === 'end') {
                setDragStartPos({ 
                  x: selectedShapeObj.x2 ?? selectedShapeObj.x, 
                  y: selectedShapeObj.y2 ?? selectedShapeObj.y 
                });
              } else {
                // For other shapes, use the mouse position
                setDragStartPos({ x, y });
              }
              
              // Save initial size - ensure we capture width or radius depending on shape type
              let newInitialSize = { width: 0, height: 0 };
              
              if (selectedShapeObj.type === 'rectangle' || selectedShapeObj.type === 'text') {
                newInitialSize = {
                  width: selectedShapeObj.width ?? 80,
                  height: selectedShapeObj.height ?? 90
                };
              } else if (selectedShapeObj.type === 'circle') {
                const radius = selectedShapeObj.radius ?? 40;
                newInitialSize = {
                  width: radius * 2,
                  height: radius * 2
                };
              }
              
              console.log('Initial size:', newInitialSize);
              setInitialSize(newInitialSize);
              
              // Reset rotation temporarily during resize to simplify calculations
              if (selectedShapeObj.rotation && selectedShapeObj.rotation !== 0) {
                console.log('Temporarily removing rotation during resize');
              }
              
              return;
            }
          }
        }
      }
      
      // Check if clicking on an existing shape
      const clickedShape = getShapeAtPoint(x, y);
      
      if (clickedShape) {
        setSelectedShape(clickedShape.id);
        setIsDragging(true);
        setDragStartPos({ x, y });
        setDragOffset({ x: 0, y: 0 });
        setDraggedShape(clickedShape);
        return;
      }
      
      // If not clicking on a shape, start drawing a new one
      setSelectedShape(null);
      setInitCords({ x1: x, y1: y });
      setIsDrawing(true);
    };

    const handleMouseMove = (event: MouseEvent) => {
      const { x, y } = getCanvasCoordinates(event, canvasElement);
      
      if (isRotating && selectedShape) {
        // Calculate rotation based on center of shape
        const shape = shapes.find(s => s.id === selectedShape);
        if (!shape) return;
        
        const width = shape.width ?? 80;
        const height = shape.height ?? 90;
        const centerX = shape.x + width / 2;
        const centerY = shape.y + height / 2;
        
        // Calculate angle
        const newAngle = calculateAngle(centerX, centerY, x, y);
        const rotationAngle = newAngle; // Or use initial angle as offset if needed
        
        // Update shape with new rotation
        setShapes(prevShapes => 
          prevShapes.map(s => {
            if (s.id === selectedShape) {
              return {
                ...s,
                rotation: rotationAngle,
                originX: centerX,
                originY: centerY
              };
            }
            return s;
          })
        );
        return;
      }
      
      if (isResizing && selectedShape && resizeHandle) {
        // Get the shape
        const shape = shapes.find(s => s.id === selectedShape);
        if (!shape) return;
        
        // Calculate delta
        const dx = x - dragStartPos.x;
        const dy = y - dragStartPos.y;
        
        console.log('Resizing shape:', shape.type, 'handle:', resizeHandle, 'dx:', dx, 'dy:', dy);
        
        // Use the resize utility function
        const resizedShape = resizeShape(shape, resizeHandle, dx, dy);
        
        // Update the shape
        setShapes(prevShapes => 
          prevShapes.map(s => {
            if (s.id === selectedShape) {
              return resizedShape;
            }
            return s;
          })
        );
        
        return;
      }
      
      if (isDragging && draggedShape) {
        // Calculate movement delta
        const dx = x - dragStartPos.x;
        const dy = y - dragStartPos.y;
        
        // Update drag offset (doesn't change the actual shapes yet)
        setDragOffset({ x: dx, y: dy });
        return;
      }
      
      if (isDrawing) {
        setTempShape(createTempShape(pickedShape, initCords.x1, initCords.y1, x, y));
      }
    };

    const handleMouseUp = () => {
      if (isRotating) {
        setIsRotating(false);
        return;
      }
      
      if (isResizing) {
        setIsResizing(false);
        setResizeHandle(null);
        return;
      }
      
      if (isDragging && draggedShape && (dragOffset.x !== 0 || dragOffset.y !== 0)) {
        // Commit the drag changes to the shapes array
        setShapes(prevShapes => 
          prevShapes.map(shape => {
            if (shape.id === draggedShape.id) {
              if (shape.type === "line") {
                return {
                  ...shape,
                  x: shape.x + dragOffset.x,
                  y: shape.y + dragOffset.y,
                  x2: (shape.x2 ?? shape.x) + dragOffset.x,
                  y2: (shape.y2 ?? shape.y) + dragOffset.y
                };
              } else {
                return {
                  ...shape,
                  x: shape.x + dragOffset.x,
                  y: shape.y + dragOffset.y
                };
              }
            }
            return shape;
          })
        );
        
        setIsDragging(false);
        setDraggedShape(null);
        setDragOffset({ x: 0, y: 0 });
        return;
      }
      
      if (isDragging) {
        setIsDragging(false);
        setDraggedShape(null);
        setDragOffset({ x: 0, y: 0 });
        return;
      }
      
      if (!tempShape) return;

      setShapes((prevShapes) => [...prevShapes, { ...tempShape, id: uuidv4() }]);
      setTempShape(null);
      setIsDrawing(false);
    };

    canvasElement.addEventListener("mousedown", handleMouseDown);
    canvasElement.addEventListener("mousemove", handleMouseMove);
    canvasElement.addEventListener("mouseup", handleMouseUp);

    return () => {
      canvasElement.removeEventListener("mousedown", handleMouseDown);
      canvasElement.removeEventListener("mousemove", handleMouseMove);
      canvasElement.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isDrawing, initCords, pickedShape, tempShape, isWritingText, shapes, 
      selectedShape, isDragging, dragStartPos, dragOffset, draggedShape, 
      isRotating, isResizing, resizeHandle, initialSize, zoom, calculateAngle, constrainPosition]);

  // Handle text writing
  const handleCanvasClick = (event: React.MouseEvent) => {
    if (!isWritingText) return;
    
    const canvasElement = canvasRef.current;
    if (!canvasElement) return;

    const { x, y } = getCanvasCoordinates(event, canvasElement);
    setTextPosition({ x, y });
  };

  // Handle shape selection from toolbar
  const handleShapeSelect = (shapeName: string) => {
    if (shapeName === 'text') {
      setIsWritingText(true);
      setPickedShape('rectangle'); // Default shape when not in text mode
    } else {
      setIsWritingText(false);
      setPickedShape(shapeName as shapeType);
    }
  };

  // Toggle sidebar open/closed
  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  // Delete the selected shape
  const deleteSelectedShape = () => {
    if (selectedShape) {
      setShapes(prevShapes => prevShapes.filter(shape => shape.id !== selectedShape));
      setSelectedShape(null);
    }
  };

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Delete shape with Delete key
      if (e.key === 'Delete' && selectedShape) {
        deleteSelectedShape();
      }
      
      // Cancel drawing with Escape key
      if (e.key === 'Escape') {
        if (isDrawing) {
          setIsDrawing(false);
          setTempShape(null);
        } else if (isDragging) {
          setIsDragging(false);
          setDraggedShape(null);
          setDragOffset({ x: 0, y: 0 });
        } else if (isRotating) {
          setIsRotating(false);
        } else if (isResizing) {
          setIsResizing(false);
          setResizeHandle(null);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedShape, isDrawing, isDragging, isRotating, isResizing]);

  // Function to check if point is on resize handle
  const getResizeHandleAtPoint = (x: number, y: number, shape: ShapeStruct): string | null => {
    if (shape.type !== 'rectangle' && shape.type !== 'text' && shape.type !== 'line' && shape.type !== 'circle') return null;
    
    // Handle size should scale with zoom
    const handleSize = 8 / zoom;
    
    if (shape.type === 'rectangle' || shape.type === 'text') {
      const width = shape.width ?? 80;
      const height = shape.type === 'text' 
        ? ((shape.fontSize ?? 16) + 10) 
        : (shape.height ?? 90);
      
      // Top left
      if (Math.abs(x - shape.x) < handleSize && Math.abs(y - shape.y) < handleSize) {
        return 'tl';
      }
      // Top center
      if (Math.abs(x - (shape.x + width/2)) < handleSize && Math.abs(y - shape.y) < handleSize) {
        return 'tc';
      }
      // Top right
      if (Math.abs(x - (shape.x + width)) < handleSize && Math.abs(y - shape.y) < handleSize) {
        return 'tr';
      }
      // Middle right
      if (Math.abs(x - (shape.x + width)) < handleSize && Math.abs(y - (shape.y + height/2)) < handleSize) {
        return 'mr';
      }
      // Bottom right
      if (Math.abs(x - (shape.x + width)) < handleSize && Math.abs(y - (shape.y + height)) < handleSize) {
        return 'br';
      }
      // Bottom center
      if (Math.abs(x - (shape.x + width/2)) < handleSize && Math.abs(y - (shape.y + height)) < handleSize) {
        return 'bc';
      }
      // Bottom left
      if (Math.abs(x - shape.x) < handleSize && Math.abs(y - (shape.y + height)) < handleSize) {
        return 'bl';
      }
      // Middle left
      if (Math.abs(x - shape.x) < handleSize && Math.abs(y - (shape.y + height/2)) < handleSize) {
        return 'ml';
      }
      
      // Rotation handle (top center + offset)
      if (Math.abs(x - (shape.x + width/2)) < handleSize && Math.abs(y - (shape.y - 20)) < handleSize) {
        return 'rotate';
      }
    } else if (shape.type === 'circle') {
      const radius = shape.radius ?? 40;
      
      // Check cardinal points for circle handles
      // Top
      if (Math.abs(x - shape.x) < handleSize && Math.abs(y - (shape.y - radius)) < handleSize) {
        return 'tc';
      }
      // Right
      if (Math.abs(x - (shape.x + radius)) < handleSize && Math.abs(y - shape.y) < handleSize) {
        return 'mr';
      }
      // Bottom
      if (Math.abs(x - shape.x) < handleSize && Math.abs(y - (shape.y + radius)) < handleSize) {
        return 'bc';
      }
      // Left
      if (Math.abs(x - (shape.x - radius)) < handleSize && Math.abs(y - shape.y) < handleSize) {
        return 'ml';
      }
    } else if (shape.type === 'line') {
      const x2 = shape.x2 ?? shape.x;
      const y2 = shape.y2 ?? shape.y;
      
      // Check endpoints - increase hitbox size for better interaction
      if (Math.abs(x - shape.x) < handleSize && Math.abs(y - shape.y) < handleSize) {
        return 'start';
      }
      if (Math.abs(x - x2) < handleSize && Math.abs(y - y2) < handleSize) {
        return 'end';
      }
    }
    
    return null;
  };

  return (
    <div ref={containerRef} className="relative w-full h-full overflow-hidden">
      <canvas
        ref={canvasRef}
        className="absolute top-0 left-0 w-full h-full bg-gray-50"
        onClick={handleCanvasClick}
      />
      
      {/* Toolbar floating on top of canvas */}
      <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-10 bg-white rounded-lg shadow-lg p-2">
        <div className="flex gap-2 items-center">
          {ToolbarShapes.map((shape, index) => (
            <button 
              key={index} 
              onClick={() => handleShapeSelect(shape.name)}
              className={`p-2 rounded ${pickedShape === shape.name || (shape.name === 'text' && isWritingText) ? 'bg-gray-200' : 'hover:bg-gray-100'}`}
            >
              {<shape.icon className="size-5" />}
            </button>
          ))}
          
          <div className="h-6 w-px bg-gray-300 mx-1"></div>
          
          {/* Zoom controls */}
          <button 
            onClick={handleZoomOut} 
            className="p-2 rounded hover:bg-gray-100"
            title="Zoom Out"
          >
            <ZoomOut className="size-5" />
          </button>
          
          <span className="text-sm font-medium">{Math.round(zoom * 100)}%</span>
          
          <button 
            onClick={handleZoomIn} 
            className="p-2 rounded hover:bg-gray-100"
            title="Zoom In"
          >
            <ZoomIn className="size-5" />
          </button>
        </div>
      </div>
      
      {/* Delete button - only show when shape is selected */}
      {selectedShape && (
        <div className="absolute top-20 left-1/2 transform -translate-x-1/2 z-10 bg-white rounded-lg shadow-lg p-2">
          <button
            onClick={deleteSelectedShape}
            className="px-3 py-2 bg-red-500 text-white rounded hover:bg-red-600 flex items-center gap-1"
            title="Delete selected shape"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 6h18"></path>
              <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path>
              <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path>
              <line x1="10" y1="11" x2="10" y2="17"></line>
              <line x1="14" y1="11" x2="14" y2="17"></line>
            </svg>
            Delete
          </button>
        </div>
      )}
      
      {/* Sidebar component */}
      <Sidebar
        isOpen={isSidebarOpen}
        onToggle={toggleSidebar}
        selectedShapeId={selectedShape}
        isTextSelected={isTextSelected}
        textOptions={textOptions}
        onTextOptionsChange={handleTextOptionsChange}
      />
      
      {textPosition && (
        <input
          style={{ 
            position: "absolute", 
            left: textPosition.x * zoom, 
            top: textPosition.y * zoom,
            transform: `scale(${zoom})`,
            transformOrigin: 'top left',
            fontFamily: textOptions.fontFamily,
            fontSize: `${textOptions.fontSize}px`,
            color: textOptions.fontColor,
            fontWeight: textOptions.isBold ? 'bold' : 'normal',
            fontStyle: textOptions.isItalic ? 'italic' : 'normal'
          }}
          className="bg-transparent"
          placeholder="Write text..."
          autoFocus
          onBlur={(e) => {
            if (e.target.value.trim()) {
            setShapes((prevShapes) => [
              ...prevShapes,
                { 
                  id: uuidv4(), 
                  type: "text", 
                  x: textPosition.x, 
                  y: textPosition.y, 
                  text: e.target.value,
                  fontSize: textOptions.fontSize,
                  fontFamily: textOptions.fontFamily,
                  fontColor: textOptions.fontColor,
                  isBold: textOptions.isBold,
                  isItalic: textOptions.isItalic
                },
              ]);
            }
            setTextPosition(null);
            setIsWritingText(false);
          }}
        />
      )}
    </div>
  );
};

export default Board;
