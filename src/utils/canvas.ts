import { CanvasElement, TextElement, ImageElement, ShapeElement } from '../types';

export const generateId = (): string => {
  return Math.random().toString(36).substring(2, 11);
};

export const drawText = (ctx: CanvasRenderingContext2D, element: TextElement) => {
  ctx.save();
  
  if (element.rotation !== 0) {
    const centerX = element.x + (element.maxWidth || 200) / 2;
    const centerY = element.y + element.fontSize / 2;
    ctx.translate(centerX, centerY);
    ctx.rotate((element.rotation * Math.PI) / 180);
    ctx.translate(-centerX, -centerY);
  }

  ctx.font = `${element.fontWeight} ${element.fontSize}px ${element.fontFamily}`;
  ctx.fillStyle = element.color;
  ctx.textAlign = element.textAlign;
  ctx.textBaseline = 'top';

  const words = element.content.split(' ');
  let line = '';
  let y = element.y;
  const maxWidth = element.maxWidth || ctx.canvas.width - element.x;
  const lineHeight = element.lineHeight || element.fontSize * 1.2;

  for (let n = 0; n < words.length; n++) {
    const testLine = line + words[n] + ' ';
    const metrics = ctx.measureText(testLine);
    const testWidth = metrics.width;
    
    if (testWidth > maxWidth && n > 0) {
      ctx.fillText(line, element.x, y);
      line = words[n] + ' ';
      y += lineHeight;
    } else {
      line = testLine;
    }
  }
  ctx.fillText(line, element.x, y);
  
  ctx.restore();
};

export const drawImage = (ctx: CanvasRenderingContext2D, element: ImageElement) => {
  return new Promise<void>((resolve) => {
    const img = new Image();
    
    if (!element.src.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    
    img.onload = () => {
      ctx.save();
      ctx.globalAlpha = element.opacity;
      
      if (element.rotation !== 0) {
        const centerX = element.x + element.width / 2;
        const centerY = element.y + element.height / 2;
        ctx.translate(centerX, centerY);
        ctx.rotate((element.rotation * Math.PI) / 180);
        ctx.translate(-centerX, -centerY);
      }

      if (element.cropRegion) {
        ctx.drawImage(
          img,
          element.cropRegion.x,
          element.cropRegion.y,
          element.cropRegion.width,
          element.cropRegion.height,
          element.x,
          element.y,
          element.width,
          element.height
        );
      } else {
        ctx.drawImage(img, element.x, element.y, element.width, element.height);
      }
      
      ctx.restore();
      resolve();
    };
    
    img.onerror = () => {
      ctx.save();
      ctx.fillStyle = '#ccc';
      ctx.fillRect(element.x, element.y, element.width, element.height);
      ctx.fillStyle = '#666';
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('图片加载失败', element.x + element.width / 2, element.y + element.height / 2);
      ctx.restore();
      resolve();
    };
    
    img.src = element.src;
  });
};

export const drawShape = (ctx: CanvasRenderingContext2D, element: ShapeElement) => {
  ctx.save();
  ctx.globalAlpha = element.opacity;
  
  if (element.rotation !== 0) {
    const centerX = element.x + element.width / 2;
    const centerY = element.y + element.height / 2;
    ctx.translate(centerX, centerY);
    ctx.rotate((element.rotation * Math.PI) / 180);
    ctx.translate(-centerX, -centerY);
  }

  ctx.fillStyle = element.fill;
  ctx.strokeStyle = element.stroke;
  ctx.lineWidth = element.strokeWidth;

  switch (element.type) {
    case 'rectangle':
      ctx.beginPath();
      ctx.rect(element.x, element.y, element.width, element.height);
      ctx.fill();
      if (element.strokeWidth > 0) ctx.stroke();
      break;
      
    case 'circle':
      ctx.beginPath();
      ctx.ellipse(
        element.x + element.width / 2,
        element.y + element.height / 2,
        element.width / 2,
        element.height / 2,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
      if (element.strokeWidth > 0) ctx.stroke();
      break;
      
    case 'triangle':
      ctx.beginPath();
      ctx.moveTo(element.x + element.width / 2, element.y);
      ctx.lineTo(element.x + element.width, element.y + element.height);
      ctx.lineTo(element.x, element.y + element.height);
      ctx.closePath();
      ctx.fill();
      if (element.strokeWidth > 0) ctx.stroke();
      break;
  }
  
  ctx.restore();
};

export const drawElement = (ctx: CanvasRenderingContext2D, element: CanvasElement): Promise<void> => {
  switch (element.type) {
    case 'text':
      return Promise.resolve(drawText(ctx, element));
    case 'image':
      return drawImage(ctx, element);
    case 'rectangle':
    case 'circle':
    case 'triangle':
      return Promise.resolve(drawShape(ctx, element));
    default:
      return Promise.resolve();
  }
};

export const drawSelection = (ctx: CanvasRenderingContext2D, element: CanvasElement) => {
  let x: number, y: number, width: number, height: number;
  
  if (element.type === 'text') {
    const textElement = element as TextElement;
    x = textElement.x;
    y = textElement.y;
    width = textElement.maxWidth || 200;
    height = textElement.fontSize * (textElement.lineHeight || 1.2);
  } else {
    x = element.x;
    y = element.y;
    width = element.width;
    height = element.height;
  }

  ctx.save();
  ctx.strokeStyle = '#0078d4';
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 5]);
  ctx.strokeRect(x - 4, y - 4, width + 8, height + 8);
  
  ctx.setLineDash([]);
  ctx.fillStyle = '#0078d4';
  
  const handleSize = 8;
  const handles = [
    { x: x - 4, y: y - 4 },
    { x: x + width / 2, y: y - 4 },
    { x: x + width + 4, y: y - 4 },
    { x: x + width + 4, y: y + height / 2 },
    { x: x + width + 4, y: y + height + 4 },
    { x: x + width / 2, y: y + height + 4 },
    { x: x - 4, y: y + height + 4 },
    { x: x - 4, y: y + height / 2 },
  ];
  
  handles.forEach(handle => {
    ctx.fillRect(handle.x - handleSize / 2, handle.y - handleSize / 2, handleSize, handleSize);
  });
  
  ctx.restore();
};

export const getElementBounds = (element: CanvasElement): { x: number; y: number; width: number; height: number } => {
  if (element.type === 'text') {
    const textElement = element as TextElement;
    return {
      x: textElement.x,
      y: textElement.y,
      width: textElement.maxWidth || 200,
      height: textElement.fontSize * (textElement.lineHeight || 1.2),
    };
  }
  return {
    x: element.x,
    y: element.y,
    width: element.width,
    height: element.height,
  };
};

export const isPointInElement = (x: number, y: number, element: CanvasElement): boolean => {
  const bounds = getElementBounds(element);
  return (
    x >= bounds.x &&
    x <= bounds.x + bounds.width &&
    y >= bounds.y &&
    y <= bounds.y + bounds.height
  );
};
