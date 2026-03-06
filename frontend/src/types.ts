export type shapeType = "rectangle" | "circle" | "line" | "text";

export interface ShapeStruct {
    id: string;
    type: shapeType;
    x: number;
    y: number;
    width?: number;
    height?: number;
    radius?: number;
    x2?: number;
    y2?: number;
    text?: string;
    fontSize?: number;
    fontFamily?: string;
    fontColor?: string;
    isBold?: boolean;
    isItalic?: boolean;
    rotation?: number; // Add rotation angle in degrees
    originX?: number; // Add rotation origin X coordinate
    originY?: number; // Add rotation origin Y coordinate
}