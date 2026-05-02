import React, { useRef, useEffect, useState, useCallback, forwardRef, useImperativeHandle } from 'react';
import { CanvasElement, ImageProcessingResult, ColorTheme, Template, Project } from '../types';
import { drawElement, drawSelection, isPointInElement, getElementBounds, generateId } from '../utils/canvas';
import { useImageProcessor } from '../hooks/useImageProcessor';

interface CanvasEditorProps {
  width: number;
  height: number;
  backgroundColor: string;
  elements: CanvasElement[];
  selectedElementId: string | null;
  onElementsChange: (elements: CanvasElement[]) => void;
  onSelectElement: (id: string | null) => void;
  colorTheme?: ColorTheme;
  onImageProcess?: (result: ImageProcessingResult) => void;
}

export interface CanvasEditorRef {
  exportAsImage: (format?: 'png' | 'jpeg', quality?: number) => Promise<string>;
  rerender: () => Promise<void>;
  getCanvas: () => HTMLCanvasElement | null;
}

const CanvasEditorComponent = forwardRef<CanvasEditorRef, CanvasEditorProps>(({
  width,
  height,
  backgroundColor,
  elements,
  selectedElementId,
  onElementsChange,
  onSelectElement,
  colorTheme,
  onImageProcess,
}, ref) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [selectedElementStart, setSelectedElementStart] = useState({ x: 0, y: 0 });
  const imageProcessor = useImageProcessor();

  const renderCanvasInternal = useCallback(async (hideSelection: boolean = false) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    ctx.fillStyle = backgroundColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (const element of elements) {
      await drawElement(ctx, element);
    }

    if (!hideSelection && selectedElementId) {
      const selectedElement = elements.find(el => el.id === selectedElementId);
      if (selectedElement) {
        drawSelection(ctx, selectedElement);
      }
    }
  }, [width, height, backgroundColor, elements, selectedElementId]);

  const renderCanvas = useCallback(() => {
    renderCanvasInternal(false);
  }, [renderCanvasInternal]);

  useEffect(() => {
    renderCanvas();
  }, [renderCanvas]);

  useImperativeHandle(ref, () => ({
    exportAsImage: async (format: 'png' | 'jpeg' = 'png', quality: number = 0.95): Promise<string> => {
      const canvas = canvasRef.current;
      if (!canvas) return '';

      await renderCanvasInternal(true);

      const mimeType = format === 'png' ? 'image/png' : 'image/jpeg';
      return canvas.toDataURL(mimeType, quality);
    },
    
    rerender: async () => {
      await renderCanvasInternal(false);
    },
    
    getCanvas: () => canvasRef.current,
  }), [renderCanvasInternal]);

  const getCanvasCoordinates = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const { x, y } = getCanvasCoordinates(e);

    const clickedElement = [...elements].reverse().find(el => isPointInElement(x, y, el));

    if (clickedElement) {
      onSelectElement(clickedElement.id);
      setIsDragging(true);
      setDragStart({ x, y });
      setSelectedElementStart({ x: clickedElement.x, y: clickedElement.y });
    } else {
      onSelectElement(null);
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDragging || !selectedElementId) return;

    const { x, y } = getCanvasCoordinates(e);
    const deltaX = x - dragStart.x;
    const deltaY = y - dragStart.y;

    const updatedElements = elements.map(el => {
      if (el.id === selectedElementId) {
        return {
          ...el,
          x: selectedElementStart.x + deltaX,
          y: selectedElementStart.y + deltaY,
        };
      }
      return el;
    });

    onElementsChange(updatedElements);
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const addTextElement = (text: string, x: number = 100, y: number = 100) => {
    const newElement: CanvasElement = {
      id: generateId(),
      type: 'text',
      content: text,
      x,
      y,
      fontSize: 24,
      fontFamily: 'Arial, sans-serif',
      fontWeight: 'normal',
      color: colorTheme?.textPrimary || '#000000',
      textAlign: 'left',
      lineHeight: 1.2,
      maxWidth: 400,
      rotation: 0,
    };

    onElementsChange([...elements, newElement]);
    onSelectElement(newElement.id);
  };

  const addImageElement = (src: string, x: number = 100, y: number = 100) => {
    const img = new Image();
    
    if (!src.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    
    img.onload = () => {
      const aspectRatio = img.width / img.height;
      let displayWidth = 200;
      let displayHeight = displayWidth / aspectRatio;

      if (displayHeight > 200) {
        displayHeight = 200;
        displayWidth = displayHeight * aspectRatio;
      }

      const newElement: CanvasElement = {
        id: generateId(),
        type: 'image',
        src,
        x,
        y,
        width: displayWidth,
        height: displayHeight,
        rotation: 0,
        opacity: 1,
      };

      onElementsChange([...elements, newElement]);
      onSelectElement(newElement.id);

      processImageWithWorker(img, displayWidth, displayHeight);
    };

    img.src = src;
  };

  const processImageWithWorker = async (img: HTMLImageElement, targetWidth: number, targetHeight: number) => {
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = img.width;
    tempCanvas.height = img.height;
    const ctx = tempCanvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(img, 0, 0);
    const imageData = ctx.getImageData(0, 0, img.width, img.height);

    try {
      const result = await imageProcessor.processImageFull(imageData, targetWidth, targetHeight);
      onImageProcess?.(result);
    } catch (error) {
      console.error('Image processing error:', error);
    }
  };

  const addShapeElement = (
    type: 'rectangle' | 'circle' | 'triangle',
    x: number = 100,
    y: number = 100,
    width: number = 100,
    height: number = 100
  ) => {
    const newElement: CanvasElement = {
      id: generateId(),
      type,
      x,
      y,
      width,
      height,
      fill: colorTheme?.primary || '#e53935',
      stroke: 'transparent',
      strokeWidth: 0,
      rotation: 0,
      opacity: 1,
    };

    onElementsChange([...elements, newElement]);
    onSelectElement(newElement.id);
  };

  const updateSelectedElement = (updates: Partial<CanvasElement>) => {
    if (!selectedElementId) return;

    const updatedElements = elements.map(el => {
      if (el.id === selectedElementId) {
        return { ...el, ...updates };
      }
      return el;
    });

    onElementsChange(updatedElements);
  };

  const deleteSelectedElement = () => {
    if (!selectedElementId) return;

    const updatedElements = elements.filter(el => el.id !== selectedElementId);
    onElementsChange(updatedElements);
    onSelectElement(null);
  };

  const duplicateSelectedElement = () => {
    if (!selectedElementId) return;

    const selectedElement = elements.find(el => el.id === selectedElementId);
    if (!selectedElement) return;

    const newElement: CanvasElement = {
      ...selectedElement,
      id: generateId(),
      x: selectedElement.x + 20,
      y: selectedElement.y + 20,
    };

    onElementsChange([...elements, newElement]);
    onSelectElement(newElement.id);
  };

  const bringToFront = () => {
    if (!selectedElementId) return;

    const selectedIndex = elements.findIndex(el => el.id === selectedElementId);
    if (selectedIndex === -1 || selectedIndex === elements.length - 1) return;

    const updatedElements = [...elements];
    const [element] = updatedElements.splice(selectedIndex, 1);
    updatedElements.push(element);

    onElementsChange(updatedElements);
  };

  const sendToBack = () => {
    if (!selectedElementId) return;

    const selectedIndex = elements.findIndex(el => el.id === selectedElementId);
    if (selectedIndex === -1 || selectedIndex === 0) return;

    const updatedElements = [...elements];
    const [element] = updatedElements.splice(selectedIndex, 1);
    updatedElements.unshift(element);

    onElementsChange(updatedElements);
  };

  return (
    <div className="canvas-editor">
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        style={{
          maxWidth: '100%',
          height: 'auto',
          cursor: isDragging ? 'grabbing' : 'default',
        }}
      />
      
      <div className="canvas-tools" style={{ marginTop: '10px', display: 'flex', gap: '8px' }}>
        <button onClick={() => addTextElement('新文字')}>添加文字</button>
        <button onClick={() => addShapeElement('rectangle')}>添加矩形</button>
        <button onClick={() => addShapeElement('circle')}>添加圆形</button>
        <button onClick={deleteSelectedElement} disabled={!selectedElementId}>
          删除选中
        </button>
        <button onClick={duplicateSelectedElement} disabled={!selectedElementId}>
          复制选中
        </button>
        <button onClick={bringToFront} disabled={!selectedElementId}>
          置顶
        </button>
        <button onClick={sendToBack} disabled={!selectedElementId}>
          置底
        </button>
      </div>

      {imageProcessor.isProcessing && (
        <div style={{ marginTop: '10px' }}>
          <span>处理中... {imageProcessor.progress}%</span>
        </div>
      )}
    </div>
  );
});

CanvasEditorComponent.displayName = 'CanvasEditor';

export const CanvasEditor = CanvasEditorComponent;
