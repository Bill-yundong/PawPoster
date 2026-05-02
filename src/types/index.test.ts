import { describe, it, expect } from 'vitest';
import {
  CanvasElement,
  TextElement,
  ImageElement,
  ShapeElement,
  ColorTheme,
  Template,
  Project,
  ImageProcessingResult,
  WorkerMessage,
  WorkerResponse,
  CanvasEditorRef,
} from './index';

describe('类型定义测试', () => {
  describe('TextElement 类型', () => {
    it('应该能够创建有效的 TextElement 对象', () => {
      const textElement: TextElement = {
        id: 'test-id',
        type: 'text',
        content: '测试文字',
        x: 100,
        y: 100,
        fontSize: 24,
        fontFamily: 'Arial',
        fontWeight: 'normal',
        color: '#000000',
        textAlign: 'center',
        lineHeight: 1.2,
        maxWidth: 300,
        rotation: 0,
      };

      expect(textElement.id).toBe('test-id');
      expect(textElement.type).toBe('text');
      expect(textElement.content).toBe('测试文字');
      expect(textElement.x).toBe(100);
      expect(textElement.y).toBe(100);
      expect(textElement.fontSize).toBe(24);
      expect(textElement.fontFamily).toBe('Arial');
      expect(textElement.fontWeight).toBe('normal');
      expect(textElement.color).toBe('#000000');
      expect(textElement.textAlign).toBe('center');
      expect(textElement.lineHeight).toBe(1.2);
      expect(textElement.maxWidth).toBe(300);
      expect(textElement.rotation).toBe(0);
    });
  });

  describe('ImageElement 类型', () => {
    it('应该能够创建有效的 ImageElement 对象', () => {
      const imageElement: ImageElement = {
        id: 'image-001',
        type: 'image',
        src: 'data:image/png;base64,test',
        x: 50,
        y: 50,
        width: 200,
        height: 150,
        rotation: 0,
        opacity: 1,
        cropRegion: {
          x: 10,
          y: 10,
          width: 180,
          height: 130,
        },
      };

      expect(imageElement.id).toBe('image-001');
      expect(imageElement.type).toBe('image');
      expect(imageElement.src).toBe('data:image/png;base64,test');
      expect(imageElement.x).toBe(50);
      expect(imageElement.y).toBe(50);
      expect(imageElement.width).toBe(200);
      expect(imageElement.height).toBe(150);
      expect(imageElement.rotation).toBe(0);
      expect(imageElement.opacity).toBe(1);
      expect(imageElement.cropRegion?.x).toBe(10);
    });

    it('应该能够创建没有 cropRegion 的 ImageElement', () => {
      const imageElement: ImageElement = {
        id: 'image-002',
        type: 'image',
        src: 'data:image/png;base64,test',
        x: 50,
        y: 50,
        width: 200,
        height: 150,
        rotation: 0,
        opacity: 1,
      };

      expect(imageElement.cropRegion).toBeUndefined();
    });
  });

  describe('ShapeElement 类型', () => {
    it('应该能够创建有效的矩形 ShapeElement', () => {
      const shapeElement: ShapeElement = {
        id: 'shape-001',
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

      expect(shapeElement.id).toBe('shape-001');
      expect(shapeElement.type).toBe('rectangle');
      expect(shapeElement.fill).toBe('#ff0000');
      expect(shapeElement.strokeWidth).toBe(2);
    });

    it('应该能够创建有效的圆形 ShapeElement', () => {
      const circleElement: ShapeElement = {
        id: 'circle-001',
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

      expect(circleElement.type).toBe('circle');
      expect(circleElement.opacity).toBe(0.8);
    });

    it('应该能够创建有效的三角形 ShapeElement', () => {
      const triangleElement: ShapeElement = {
        id: 'triangle-001',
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

      expect(triangleElement.type).toBe('triangle');
    });
  });

  describe('CanvasElement 联合类型', () => {
    it('应该能够将任何元素类型赋值给 CanvasElement', () => {
      const textElement: CanvasElement = {
        id: 'test',
        type: 'text',
        content: 'text',
        x: 0,
        y: 0,
        fontSize: 16,
        fontFamily: 'Arial',
        fontWeight: 'normal',
        color: '#000',
        textAlign: 'left',
        lineHeight: 1,
        maxWidth: 100,
        rotation: 0,
      };

      const imageElement: CanvasElement = {
        id: 'test',
        type: 'image',
        src: 'data:test',
        x: 0,
        y: 0,
        width: 100,
        height: 100,
        rotation: 0,
        opacity: 1,
      };

      const shapeElement: CanvasElement = {
        id: 'test',
        type: 'rectangle',
        x: 0,
        y: 0,
        width: 100,
        height: 100,
        fill: '#000',
        stroke: '#fff',
        strokeWidth: 1,
        rotation: 0,
        opacity: 1,
      };

      expect(textElement.type).toBe('text');
      expect(imageElement.type).toBe('image');
      expect(shapeElement.type).toBe('rectangle');
    });
  });

  describe('ColorTheme 类型', () => {
    it('应该能够创建有效的 ColorTheme 对象', () => {
      const theme: ColorTheme = {
        id: 'theme-test',
        name: '测试主题',
        primary: '#e53935',
        secondary: '#ffcdd2',
        accent: '#b71c1c',
        background: '#ffffff',
        textPrimary: '#212121',
        textSecondary: '#757575',
      };

      expect(theme.id).toBe('theme-test');
      expect(theme.name).toBe('测试主题');
      expect(theme.primary).toBe('#e53935');
      expect(theme.secondary).toBe('#ffcdd2');
      expect(theme.accent).toBe('#b71c1c');
      expect(theme.background).toBe('#ffffff');
      expect(theme.textPrimary).toBe('#212121');
      expect(theme.textSecondary).toBe('#757575');
    });
  });

  describe('Template 类型', () => {
    it('应该能够创建有效的 Template 对象', () => {
      const now = Date.now();
      const template: Template = {
        id: 'template-001',
        name: '紧急寻狗模板',
        description: '用于紧急情况的寻狗启事模板',
        thumbnail: 'data:image/png;base64,thumb',
        width: 800,
        height: 600,
        backgroundColor: '#ffffff',
        elements: [],
        isEmergency: true,
        createdAt: now,
        updatedAt: now,
      };

      expect(template.id).toBe('template-001');
      expect(template.name).toBe('紧急寻狗模板');
      expect(template.width).toBe(800);
      expect(template.height).toBe(600);
      expect(template.isEmergency).toBe(true);
      expect(template.createdAt).toBe(now);
    });
  });

  describe('Project 类型', () => {
    it('应该能够创建有效的 Project 对象', () => {
      const now = Date.now();
      const project: Project = {
        id: 'project-001',
        name: '我的寻狗启事',
        width: 800,
        height: 600,
        backgroundColor: '#fafafa',
        elements: [],
        createdAt: now,
        updatedAt: now,
      };

      expect(project.id).toBe('project-001');
      expect(project.name).toBe('我的寻狗启事');
      expect(project.width).toBe(800);
      expect(project.height).toBe(600);
      expect(project.backgroundColor).toBe('#fafafa');
    });
  });

  describe('ImageProcessingResult 类型', () => {
    it('应该能够创建成功的 ImageProcessingResult 对象', () => {
      const mockImageData = {
        data: new Uint8ClampedArray(4),
        width: 1,
        height: 1,
      };

      const result: ImageProcessingResult = {
        success: true,
        saliencyMap: mockImageData,
        cropRegion: {
          x: 10,
          y: 10,
          width: 200,
          height: 150,
        },
        dominantColors: ['#ff0000', '#00ff00', '#0000ff'],
      };

      expect(result.success).toBe(true);
      expect(result.saliencyMap).toBeDefined();
      expect(result.cropRegion?.width).toBe(200);
      expect(result.dominantColors?.length).toBe(3);
    });

    it('应该能够创建失败的 ImageProcessingResult 对象', () => {
      const result: ImageProcessingResult = {
        success: false,
        error: '图片处理失败',
      };

      expect(result.success).toBe(false);
      expect(result.error).toBe('图片处理失败');
    });
  });
});
