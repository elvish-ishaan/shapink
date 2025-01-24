export interface ShapeStruct {
    id: string;
    type: 'rectangle' | 'circle' | 'line' | 'polygon' | 'path'; // Add more shapes as needed
    x: number;
    y: number;
    x2?: number; //for drawing lines
    y2?: number;
    // Add specific properties for each shape type:
    width?: number;
    height?: number;
    radius?: number;
    points?: number[][]; // For polygon and path
  }

export type shapeType = 'rectangle' | 'circle' | 'line' | 'polygon' | 'path'; // Add more shapes as needed