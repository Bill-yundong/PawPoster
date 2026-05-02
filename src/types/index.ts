export interface TextElement {
  id: string;
  type: 'text';
  content: string;
  x: number;
  y: number;
  fontSize: number;
  fontFamily: string;
  fontWeight: string;
  color: string;
  textAlign: 'left' | 'center' | 'right';
  lineHeight: number;
  maxWidth: number;
  rotation: number;
}

export interface ImageElement {
  id: string;
  type: 'image';
  src: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  cropRegion?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

export interface ShapeElement {
  id: string;
  type: 'rectangle' | 'circle' | 'triangle';
  x: number;
  y: number;
  width: number;
  height: number;
  fill: string;
  stroke: string;
  strokeWidth: number;
  rotation: number;
  opacity: number;
}

export type CanvasElement = TextElement | ImageElement | ShapeElement;

export interface ColorTheme {
  id: string;
  name: string;
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  textPrimary: string;
  textSecondary: string;
}

export interface Template {
  id: string;
  name: string;
  description: string;
  thumbnail: string;
  width: number;
  height: number;
  backgroundColor: string;
  elements: CanvasElement[];
  isEmergency: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface Project {
  id: string;
  name: string;
  width: number;
  height: number;
  backgroundColor: string;
  elements: CanvasElement[];
  createdAt: number;
  updatedAt: number;
}

export interface ImageProcessingResult {
  success: boolean;
  saliencyMap?: ImageData;
  cropRegion?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  dominantColors?: string[];
  error?: string;
}

export interface WorkerMessage {
  type: 'processImage' | 'detectSaliency' | 'autoCrop';
  payload: {
    imageData: ImageData;
    targetWidth?: number;
    targetHeight?: number;
  };
}

export interface WorkerResponse {
  type: 'success' | 'error' | 'progress';
  payload?: ImageProcessingResult;
  error?: string;
  progress?: number;
}
