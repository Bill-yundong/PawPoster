import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  generateId,
  getElementBounds,
  isPointInElement,
  drawText,
  drawImage,
  drawShape,
  drawElement,
} from './canvas';
import { CanvasElement, TextElement, ImageElement, ShapeElement } from '../types';

describe('canvas.ts - 工具函数测试', () => {
  let canvas: HTMLCanvasElement;
  let mockCtx: any;

  beforeEach(() => {
    mockCtx = {
      save: vi.fn(),
      restore: vi.fn(),
      clearRect: vi.fn(),
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 0,
      globalAlpha: 1,
      fillRect: vi.fn(),
      strokeRect: vi.fn(),
      beginPath: vi.fn(),
      closePath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      ellipse: vi.fn(),
      rect: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      drawImage: vi.fn(),
      fillText: vi.fn(),
      measureText: vi.fn(() => ({ width: 100 })),
      font: '',
      textAlign: 'left' as CanvasTextAlign,
      textBaseline: 'top' as CanvasTextBaseline,
      fillStyleAlpha: 1,
      setLineDash: vi.fn(),
      translate: vi.fn(),
      rotate: vi.fn(),
      getTransform: vi.fn(),
      setTransform: vi.fn(),
    };

    const originalCreateElement = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation((tagName: string) => {
      if (tagName === 'canvas') {
        return {
          width: 800,
          height: 600,
          getContext: vi.fn(() => mockCtx),
        } as unknown as HTMLCanvasElement;
      }
      return originalCreateElement(tagName);
    });

    canvas = document.createElement('canvas');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('generateId', () => {
    it('应该生成唯一的 ID', () => {
      const id1 = generateId();
      const id2 = generateId();
      
      expect(id1).toBeDefined();
      expect(typeof id1).toBe('string');
      expect(id1.length).toBeGreaterThan(0);
      expect(id1).not.toBe(id2);
    });

    it('应该生成不同的 ID 每次调用', () => {
      const ids = new Set<string>();
      for (let i = 0; i < 100; i++) {
        const id = generateId();
        expect(ids.has(id)).toBe(false);
        ids.add(id);
      }
    });
  });

  describe('getElementBounds', () => {
    it('应该正确获取文字元素的边界', () => {
      const textElement: TextElement = {
        id: 'test-text',
        type: 'text',
        content: '测试文字',
        x: 100,
        y: 200,
        fontSize: 24,
        fontFamily: 'Arial',
        fontWeight: 'normal',
        color: '#000000',
        textAlign: 'left',
        lineHeight: 1.2,
        maxWidth: 300,
        rotation: 0,
      };

      const bounds = getElementBounds(textElement);
      
      expect(bounds.x).toBe(100);
      expect(bounds.y).toBe(200);
      expect(bounds.width).toBe(300);
      expect(bounds.height).toBeCloseTo(28.8, 1);
    });

    it('应该正确获取图片元素的边界', () => {
      const imageElement: ImageElement = {
        id: 'test-image',
        type: 'image',
        src: 'data:image/png;base64,test',
        x: 50,
        y: 60,
        width: 200,
        height: 150,
        rotation: 0,
        opacity: 1,
      };

      const bounds = getElementBounds(imageElement);
      
      expect(bounds.x).toBe(50);
      expect(bounds.y).toBe(60);
      expect(bounds.width).toBe(200);
      expect(bounds.height).toBe(150);
    });

    it('应该正确获取形状元素的边界', () => {
      const shapeElement: ShapeElement = {
        id: 'test-shape',
        type: 'rectangle',
        x: 10,
        y: 20,
        width: 100,
        height: 80,
        fill: '#ff0000',
        stroke: '#000000',
        strokeWidth: 2,
        rotation: 0,
        opacity: 1,
      };

      const bounds = getElementBounds(shapeElement);
      
      expect(bounds.x).toBe(10);
      expect(bounds.y).toBe(20);
      expect(bounds.width).toBe(100);
      expect(bounds.height).toBe(80);
    });
  });

  describe('isPointInElement', () => {
    it('应该正确检测点是否在图片元素内', () => {
      const imageElement: ImageElement = {
        id: 'test-image',
        type: 'image',
        src: 'data:image/png;base64,test',
        x: 100,
        y: 100,
        width: 200,
        height: 150,
        rotation: 0,
        opacity: 1,
      };

      expect(isPointInElement(100, 100, imageElement)).toBe(true);
      expect(isPointInElement(200, 150, imageElement)).toBe(true);
      expect(isPointInElement(300, 250, imageElement)).toBe(true);
      expect(isPointInElement(99, 100, imageElement)).toBe(false);
      expect(isPointInElement(100, 99, imageElement)).toBe(false);
      expect(isPointInElement(301, 250, imageElement)).toBe(false);
      expect(isPointInElement(300, 251, imageElement)).toBe(false);
    });

    it('应该正确检测点是否在文字元素内', () => {
      const textElement: TextElement = {
        id: 'test-text',
        type: 'text',
        content: '测试文字',
        x: 50,
        y: 50,
        fontSize: 24,
        fontFamily: 'Arial',
        fontWeight: 'normal',
        color: '#000000',
        textAlign: 'left',
        lineHeight: 1.2,
        maxWidth: 200,
        rotation: 0,
      };

      expect(isPointInElement(50, 50, textElement)).toBe(true);
      expect(isPointInElement(150, 50, textElement)).toBe(true);
      expect(isPointInElement(250, 70, textElement)).toBe(true);
      expect(isPointInElement(49, 50, textElement)).toBe(false);
    });
  });

  describe('drawText', () => {
    it('应该正确调用 Canvas API 绘制文字', () => {
      const textElement: TextElement = {
        id: 'test-text',
        type: 'text',
        content: 'Test Text',
        x: 100,
        y: 100,
        fontSize: 24,
        fontFamily: 'Arial',
        fontWeight: 'normal',
        color: '#000000',
        textAlign: 'left',
        lineHeight: 1.2,
        maxWidth: 300,
        rotation: 0,
      };

      expect(() => {
        drawText(mockCtx, textElement);
      }).not.toThrow();

      expect(mockCtx.save).toHaveBeenCalled();
      expect(mockCtx.fillText).toHaveBeenCalled();
      expect(mockCtx.restore).toHaveBeenCalled();
    });

    it('应该正确处理带旋转的文字', () => {
      const textElement: TextElement = {
        id: 'test-text',
        type: 'text',
        content: 'Rotated Text',
        x: 100,
        y: 100,
        fontSize: 24,
        fontFamily: 'Arial',
        fontWeight: 'normal',
        color: '#ff0000',
        textAlign: 'center',
        lineHeight: 1.2,
        maxWidth: 200,
        rotation: 45,
      };

      expect(() => {
        drawText(mockCtx, textElement);
      }).not.toThrow();

      expect(mockCtx.translate).toHaveBeenCalled();
      expect(mockCtx.rotate).toHaveBeenCalled();
    });
  });

  describe('drawShape', () => {
    it('应该正确调用 Canvas API 绘制矩形', () => {
      const rectElement: ShapeElement = {
        id: 'test-rect',
        type: 'rectangle',
        x: 50,
        y: 50,
        width: 100,
        height: 80,
        fill: '#ff0000',
        stroke: '#000000',
        strokeWidth: 2,
        rotation: 0,
        opacity: 1,
      };

      expect(() => {
        drawShape(mockCtx, rectElement);
      }).not.toThrow();

      expect(mockCtx.beginPath).toHaveBeenCalled();
      expect(mockCtx.rect).toHaveBeenCalledWith(50, 50, 100, 80);
      expect(mockCtx.fill).toHaveBeenCalled();
      expect(mockCtx.stroke).toHaveBeenCalled();
    });

    it('应该正确调用 Canvas API 绘制圆形', () => {
      const circleElement: ShapeElement = {
        id: 'test-circle',
        type: 'circle',
        x: 100,
        y: 100,
        width: 80,
        height: 80,
        fill: '#00ff00',
        stroke: 'transparent',
        strokeWidth: 0,
        rotation: 0,
        opacity: 0.8,
      };

      expect(() => {
        drawShape(mockCtx, circleElement);
      }).not.toThrow();

      expect(mockCtx.ellipse).toHaveBeenCalled();
      expect(mockCtx.fill).toHaveBeenCalled();
    });

    it('应该正确调用 Canvas API 绘制三角形', () => {
      const triangleElement: ShapeElement = {
        id: 'test-triangle',
        type: 'triangle',
        x: 50,
        y: 50,
        width: 100,
        height: 100,
        fill: '#0000ff',
        stroke: '#ffffff',
        strokeWidth: 3,
        rotation: 0,
        opacity: 1,
      };

      expect(() => {
        drawShape(mockCtx, triangleElement);
      }).not.toThrow();

      expect(mockCtx.moveTo).toHaveBeenCalled();
      expect(mockCtx.lineTo).toHaveBeenCalledTimes(2);
      expect(mockCtx.closePath).toHaveBeenCalled();
    });

    it('应该正确处理带旋转的形状', () => {
      const rotatedRect: ShapeElement = {
        id: 'test-rotated',
        type: 'rectangle',
        x: 100,
        y: 100,
        width: 60,
        height: 40,
        fill: '#ffff00',
        stroke: '#000000',
        strokeWidth: 1,
        rotation: 30,
        opacity: 1,
      };

      expect(() => {
        drawShape(mockCtx, rotatedRect);
      }).not.toThrow();

      expect(mockCtx.translate).toHaveBeenCalled();
      expect(mockCtx.rotate).toHaveBeenCalledWith((30 * Math.PI) / 180);
    });
  });

  describe('drawElement', () => {
    it('应该能够绘制任何类型的元素', async () => {
      const textElement: CanvasElement = {
        id: 'test-text',
        type: 'text',
        content: 'Test',
        x: 50,
        y: 50,
        fontSize: 24,
        fontFamily: 'Arial',
        fontWeight: 'normal',
        color: '#000000',
        textAlign: 'left',
        lineHeight: 1.2,
        maxWidth: 200,
        rotation: 0,
      };

      const shapeElement: CanvasElement = {
        id: 'test-shape',
        type: 'rectangle',
        x: 100,
        y: 100,
        width: 50,
        height: 50,
        fill: '#ff0000',
        stroke: 'transparent',
        strokeWidth: 0,
        rotation: 0,
        opacity: 1,
      };

      await expect(drawElement(mockCtx, textElement)).resolves.not.toThrow();
      await expect(drawElement(mockCtx, shapeElement)).resolves.not.toThrow();
    });
  });
});
