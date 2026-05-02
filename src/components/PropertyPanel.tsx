import React from 'react';
import { CanvasElement, TextElement, ImageElement, ShapeElement } from '../types';

interface PropertyPanelProps {
  selectedElement: CanvasElement | null;
  onUpdateElement: (updates: Partial<CanvasElement>) => void;
  colorThemes: string[];
}

export const PropertyPanel: React.FC<PropertyPanelProps> = ({
  selectedElement,
  onUpdateElement,
  colorThemes,
}) => {
  if (!selectedElement) {
    return (
      <div className="property-panel" style={{ padding: '16px' }}>
        <p style={{ color: '#666', fontSize: '14px' }}>
          选择一个元素以编辑其属性
        </p>
      </div>
    );
  }

  const handleNumberInput = (
    key: keyof CanvasElement,
    value: string
  ) => {
    const numValue = parseFloat(value);
    if (!isNaN(numValue)) {
      onUpdateElement({ [key]: numValue });
    }
  };

  const renderTextProperties = (element: TextElement) => (
    <>
      <div className="property-group">
        <label style={{ fontSize: '12px', color: '#666', marginBottom: '4px', display: 'block' }}>
          文字内容
        </label>
        <textarea
          value={element.content}
          onChange={(e) => onUpdateElement({ content: e.target.value })}
          style={{
            width: '100%',
            padding: '8px',
            border: '1px solid #ddd',
            borderRadius: '4px',
            fontSize: '13px',
            minHeight: '60px',
            resize: 'vertical',
          }}
        />
      </div>

      <div className="property-group">
        <label style={{ fontSize: '12px', color: '#666', marginBottom: '4px', display: 'block' }}>
          字体大小
        </label>
        <input
          type="number"
          value={element.fontSize}
          onChange={(e) => handleNumberInput('fontSize', e.target.value)}
          min={8}
          max={200}
          style={{
            width: '100%',
            padding: '8px',
            border: '1px solid #ddd',
            borderRadius: '4px',
            fontSize: '13px',
          }}
        />
      </div>

      <div className="property-group">
        <label style={{ fontSize: '12px', color: '#666', marginBottom: '4px', display: 'block' }}>
          字体
        </label>
        <select
          value={element.fontFamily}
          onChange={(e) => onUpdateElement({ fontFamily: e.target.value })}
          style={{
            width: '100%',
            padding: '8px',
            border: '1px solid #ddd',
            borderRadius: '4px',
            fontSize: '13px',
          }}
        >
          <option value="Arial, sans-serif">Arial</option>
          <option value="Times New Roman, serif">Times New Roman</option>
          <option value="Georgia, serif">Georgia</option>
          <option value="Verdana, sans-serif">Verdana</option>
          <option value="Courier New, monospace">Courier New</option>
          <option value="'Microsoft YaHei', sans-serif">微软雅黑</option>
          <option value="'SimHei', sans-serif">黑体</option>
          <option value="'SimSun', serif">宋体</option>
        </select>
      </div>

      <div className="property-group">
        <label style={{ fontSize: '12px', color: '#666', marginBottom: '4px', display: 'block' }}>
          字重
        </label>
        <select
          value={element.fontWeight}
          onChange={(e) => onUpdateElement({ fontWeight: e.target.value })}
          style={{
            width: '100%',
            padding: '8px',
            border: '1px solid #ddd',
            borderRadius: '4px',
            fontSize: '13px',
          }}
        >
          <option value="normal">正常</option>
          <option value="bold">粗体</option>
          <option value="lighter">细体</option>
        </select>
      </div>

      <div className="property-group">
        <label style={{ fontSize: '12px', color: '#666', marginBottom: '4px', display: 'block' }}>
          对齐方式
        </label>
        <select
          value={element.textAlign}
          onChange={(e) => onUpdateElement({ textAlign: e.target.value as 'left' | 'center' | 'right' })}
          style={{
            width: '100%',
            padding: '8px',
            border: '1px solid #ddd',
            borderRadius: '4px',
            fontSize: '13px',
          }}
        >
          <option value="left">左对齐</option>
          <option value="center">居中</option>
          <option value="right">右对齐</option>
        </select>
      </div>

      <div className="property-group">
        <label style={{ fontSize: '12px', color: '#666', marginBottom: '4px', display: 'block' }}>
          最大宽度
        </label>
        <input
          type="number"
          value={element.maxWidth}
          onChange={(e) => handleNumberInput('maxWidth', e.target.value)}
          min={50}
          max={1000}
          style={{
            width: '100%',
            padding: '8px',
            border: '1px solid #ddd',
            borderRadius: '4px',
            fontSize: '13px',
          }}
        />
      </div>
    </>
  );

  const renderImageProperties = (element: ImageElement) => (
    <>
      <div className="property-group">
        <img
          src={element.src}
          alt="Preview"
          style={{
            width: '100%',
            maxHeight: '150px',
            objectFit: 'contain',
            borderRadius: '4px',
            marginBottom: '8px',
          }}
        />
      </div>

      <div className="property-group">
        <label style={{ fontSize: '12px', color: '#666', marginBottom: '4px', display: 'block' }}>
          不透明度
        </label>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={element.opacity}
          onChange={(e) => handleNumberInput('opacity', e.target.value)}
          style={{ width: '100%' }}
        />
        <span style={{ fontSize: '12px', color: '#666' }}>
          {Math.round(element.opacity * 100)}%
        </span>
      </div>
    </>
  );

  const renderShapeProperties = (element: ShapeElement) => (
    <>
      <div className="property-group">
        <label style={{ fontSize: '12px', color: '#666', marginBottom: '4px', display: 'block' }}>
          填充颜色
        </label>
        <input
          type="color"
          value={element.fill}
          onChange={(e) => onUpdateElement({ fill: e.target.value })}
          style={{
            width: '100%',
            height: '36px',
            border: '1px solid #ddd',
            borderRadius: '4px',
            cursor: 'pointer',
          }}
        />
      </div>

      <div className="property-group">
        <label style={{ fontSize: '12px', color: '#666', marginBottom: '4px', display: 'block' }}>
          边框颜色
        </label>
        <input
          type="color"
          value={element.stroke === 'transparent' ? '#000000' : element.stroke}
          onChange={(e) => onUpdateElement({ stroke: e.target.value })}
          style={{
            width: '100%',
            height: '36px',
            border: '1px solid #ddd',
            borderRadius: '4px',
            cursor: 'pointer',
          }}
        />
      </div>

      <div className="property-group">
        <label style={{ fontSize: '12px', color: '#666', marginBottom: '4px', display: 'block' }}>
          边框宽度
        </label>
        <input
          type="number"
          value={element.strokeWidth}
          onChange={(e) => handleNumberInput('strokeWidth', e.target.value)}
          min={0}
          max={20}
          style={{
            width: '100%',
            padding: '8px',
            border: '1px solid #ddd',
            borderRadius: '4px',
            fontSize: '13px',
          }}
        />
      </div>

      <div className="property-group">
        <label style={{ fontSize: '12px', color: '#666', marginBottom: '4px', display: 'block' }}>
          不透明度
        </label>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={element.opacity}
          onChange={(e) => handleNumberInput('opacity', e.target.value)}
          style={{ width: '100%' }}
        />
        <span style={{ fontSize: '12px', color: '#666' }}>
          {Math.round(element.opacity * 100)}%
        </span>
      </div>
    </>
  );

  const renderCommonProperties = (element: CanvasElement) => (
    <>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '8px',
        }}
      >
        <div className="property-group">
          <label style={{ fontSize: '12px', color: '#666', marginBottom: '4px', display: 'block' }}>
            X 位置
          </label>
          <input
            type="number"
            value={Math.round(element.x)}
            onChange={(e) => handleNumberInput('x', e.target.value)}
            style={{
              width: '100%',
              padding: '8px',
              border: '1px solid #ddd',
              borderRadius: '4px',
              fontSize: '13px',
            }}
          />
        </div>

        <div className="property-group">
          <label style={{ fontSize: '12px', color: '#666', marginBottom: '4px', display: 'block' }}>
            Y 位置
          </label>
          <input
            type="number"
            value={Math.round(element.y)}
            onChange={(e) => handleNumberInput('y', e.target.value)}
            style={{
              width: '100%',
              padding: '8px',
              border: '1px solid #ddd',
              borderRadius: '4px',
              fontSize: '13px',
            }}
          />
        </div>
      </div>

      {element.type !== 'text' && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '8px',
          }}
        >
          <div className="property-group">
            <label style={{ fontSize: '12px', color: '#666', marginBottom: '4px', display: 'block' }}>
              宽度
            </label>
            <input
              type="number"
              value={Math.round(element.width)}
              onChange={(e) => handleNumberInput('width', e.target.value)}
              min={10}
              style={{
                width: '100%',
                padding: '8px',
                border: '1px solid #ddd',
                borderRadius: '4px',
                fontSize: '13px',
              }}
            />
          </div>

          <div className="property-group">
            <label style={{ fontSize: '12px', color: '#666', marginBottom: '4px', display: 'block' }}>
              高度
            </label>
            <input
              type="number"
              value={Math.round(element.height)}
              onChange={(e) => handleNumberInput('height', e.target.value)}
              min={10}
              style={{
                width: '100%',
                padding: '8px',
                border: '1px solid #ddd',
                borderRadius: '4px',
                fontSize: '13px',
              }}
            />
          </div>
        </div>
      )}

      <div className="property-group">
        <label style={{ fontSize: '12px', color: '#666', marginBottom: '4px', display: 'block' }}>
          旋转角度
        </label>
        <input
          type="range"
          min={-180}
          max={180}
          value={element.rotation}
          onChange={(e) => handleNumberInput('rotation', e.target.value)}
          style={{ width: '100%' }}
        />
        <span style={{ fontSize: '12px', color: '#666' }}>
          {element.rotation}°
        </span>
      </div>

      {element.type === 'text' && (
        <div className="property-group">
          <label style={{ fontSize: '12px', color: '#666', marginBottom: '4px', display: 'block' }}>
            文字颜色
          </label>
          <input
            type="color"
            value={(element as TextElement).color}
            onChange={(e) => onUpdateElement({ color: e.target.value })}
            style={{
              width: '100%',
              height: '36px',
              border: '1px solid #ddd',
              borderRadius: '4px',
              cursor: 'pointer',
            }}
          />
        </div>
      )}
    </>
  );

  return (
    <div
      className="property-panel"
      style={{
        padding: '16px',
        backgroundColor: 'white',
        borderRadius: '8px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
      }}
    >
      <h3
        style={{
          fontSize: '14px',
          fontWeight: '600',
          marginBottom: '16px',
          color: '#333',
          borderBottom: '1px solid #eee',
          paddingBottom: '8px',
        }}
      >
        属性面板
      </h3>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div className="property-group">
          <label style={{ fontSize: '12px', color: '#666', marginBottom: '4px', display: 'block' }}>
            元素类型
          </label>
          <div
            style={{
              padding: '8px',
              backgroundColor: '#f5f5f5',
              borderRadius: '4px',
              fontSize: '13px',
              color: '#333',
            }}
          >
            {selectedElement.type === 'text'
              ? '文字'
              : selectedElement.type === 'image'
              ? '图片'
              : selectedElement.type === 'rectangle'
              ? '矩形'
              : selectedElement.type === 'circle'
              ? '圆形'
              : '三角形'}
          </div>
        </div>

        {renderCommonProperties(selectedElement)}

        {selectedElement.type === 'text' && renderTextProperties(selectedElement as TextElement)}
        {selectedElement.type === 'image' && renderImageProperties(selectedElement as ImageElement)}
        {(selectedElement.type === 'rectangle' ||
          selectedElement.type === 'circle' ||
          selectedElement.type === 'triangle') &&
          renderShapeProperties(selectedElement as ShapeElement)}
      </div>
    </div>
  );
};
