import React, { useEffect, useRef, useState } from "react";
import rough from "roughjs";
import { ToolbarShapes } from "../lib/constants";
import { ShapeStruct, shapeType } from "../types";
import { v4 as uuidv4 } from "uuid";



const Board = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [pickedShape, setPickedShape] = useState<shapeType>("rectangle");
  const [shapes, setShapes] = useState<ShapeStruct[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [initCords, setInitCords] = useState<{ x1: number; y1: number }>({
    x1: 0,
    y1: 0,
  });
  const [tempShape, setTempShape] = useState<ShapeStruct | null>(null); // Temporary shape
  const [isWrittingTxt, setIsWrittingTxt] = useState<boolean>(true)

  useEffect(() => {
    const canvasElement = canvasRef.current;
    if (!canvasElement) return;

    const canvas = rough.canvas(canvasElement);

    const renderShapes = () => {
      const ctx = canvasElement.getContext("2d");
      if (!ctx) return;

      // Clear the canvas
      ctx.clearRect(0, 0, canvasElement.width, canvasElement.height);

      // Redraw all finalized shapes
      //TODO: this fun is getting called on every render which should not happen it 
      //should only render newly shape not all 
      shapes.forEach((shape) => {
       switch(shape.type){
        case 'rectangle':
          canvas.rectangle(shape.x, shape.y, shape.width ?? 80, shape.height ?? 90);
          break
        case 'circle':
          canvas.circle(shape.x, shape.y, shape.radius ?? 40);
          break
        case 'line':
          canvas.line(shape.x, shape.y, shape.x2 ?? 20, shape.y2 ?? 20);
          break
       }
       

      });

      // Draw the temporary shape (if any)
      if (tempShape) {
        switch (tempShape.type) {
          case "rectangle":
            canvas.rectangle(
              tempShape.x,
              tempShape.y,
              tempShape.width ?? 90,
              tempShape.height ?? 90
            );
            break;
          case "circle":
            canvas.circle(
              tempShape.x,
              tempShape.y,
              tempShape.radius ?? 45
            );
            break;
          case "line":
            canvas.line(
              tempShape.x ?? tempShape.x,
              tempShape.y ?? tempShape.y,
              tempShape.x2 ?? 10,
              tempShape.y2 ?? 10
            );
            break;
      
          default:
            console.warn("Unknown shape type:", tempShape.type);
              }
            }

    };

    renderShapes(); // Render initially and after every shape addition

    const handleMouseDown = (event: MouseEvent) => {
      const rect = canvasElement.getBoundingClientRect();
      setInitCords({
        x1: event.clientX - rect.left,
        y1: event.clientY - rect.top,
      });
      setIsDrawing(true);
    };

    const handleMouseMove = (event: MouseEvent) => {
      if (!isDrawing) return;

      const rect = canvasElement.getBoundingClientRect();
      const endX = event.clientX - rect.left;
      const endY = event.clientY - rect.top;
      const width = endX - initCords.x1;
      const height = endY - initCords.y1;

      switch (pickedShape) {
        case "rectangle":
          setTempShape({
            id: "temp", // Temporary ID
            type: pickedShape,
            x: initCords.x1,
            y: initCords.y1,
            width,
            height,
          });
          break;
        case "circle":
          setTempShape({
            id: "temp", // Temporary ID
            type: pickedShape,
            x: initCords.x1,
            y: initCords.y1,
            radius: endX - initCords.x1
          });
          break;
        case "line":
          setTempShape({
            id: "temp", // Temporary ID
            type: pickedShape,
            x: initCords.x1,
            y: initCords.y1,
            x2: event.clientX,
            y2: event.clientY
          });
          break;
    
        default:
          console.warn("Unknown shape type:", pickedShape);
      }
    };

    const handleMouseUp = () => {
      if (!tempShape) return;

      // Finalize the shape
      setShapes((prevShapes) => [
        ...prevShapes,
        { ...tempShape, id: uuidv4() }, // Assign a unique ID
      ]);

      // Reset tempShape and drawing state
      setTempShape(null);
      setIsDrawing(false);
    };

    // const handleMouseClick = (event: MouseEvent) => {
    //   if(!isWrittingTxt) return
    //   const ctx = canvasElement.getContext("2d");
    //   if (!ctx) return;
    //   ctx.font = "50px Arial";
    //   ctx.fillText("Hello World",event.clientX, event.clientY);

    // }

    canvasElement.addEventListener("mousedown", handleMouseDown);
    canvasElement.addEventListener("mousemove", handleMouseMove);
    canvasElement.addEventListener("mouseup", handleMouseUp);
    canvasElement.addEventListener("click", handleMouseClick);

    // Cleanup event listeners
    return () => {
      canvasElement.removeEventListener("mousedown", handleMouseDown);
      canvasElement.removeEventListener("mousemove", handleMouseMove);
      canvasElement.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isDrawing, initCords, pickedShape, shapes, tempShape, isWrittingTxt]);

  useEffect(() => { console.log(shapes, 'shapes ......')}, [shapes])

  return (
    <div>
      <div className="flex justify-center items-center shadow-md w-auto -mt-5">
        <div className="flex gap-2">
          {ToolbarShapes.map((shape, index) => (
            <button key={index} onClick={()=> setPickedShape(shape.name as shapeType)}>
              {<shape.icon className="size-5 hover:bg-gray-300" />}
            </button>
          ))}
        </div>
      </div>
      <canvas
        ref={canvasRef}
        width={window.innerWidth}
        height={window.innerHeight}
        className="bg-gray-50 border border-red-600"
      />
    </div>
  );
};

export default Board;
