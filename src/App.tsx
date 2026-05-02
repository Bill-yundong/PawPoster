import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  CanvasElement,
  ColorTheme,
  Template,
  Project,
  ImageProcessingResult,
} from './types';
import { CanvasEditor, CanvasEditorRef } from './components/CanvasEditor';
import { ColorThemeSelector } from './components/ColorThemeSelector';
import { PropertyPanel } from './components/PropertyPanel';
import { ImageUploader } from './components/ImageUploader';
import {
  initDefaultData,
  colorThemeDB,
  templateDB,
  projectDB,
  defaultColorThemes,
} from './utils/indexedDB';
import { generateId } from './utils/canvas';
import { Download, Save, AlertTriangle, Clock, Trash2, FileText, Palette, Image } from 'lucide-react';
import './App.css';

function App() {
  const [canvasWidth, setCanvasWidth] = useState(800);
  const [canvasHeight, setCanvasHeight] = useState(600);
  const [backgroundColor, setBackgroundColor] = useState('#ffffff');
  const [elements, setElements] = useState<CanvasElement[]>([]);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [colorThemes, setColorThemes] = useState<ColorTheme[]>(defaultColorThemes);
  const [selectedColorTheme, setSelectedColorTheme] = useState<ColorTheme | null>(null);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [isEmergencyMode, setIsEmergencyMode] = useState(false);
  const [imageProcessingResult, setImageProcessingResult] = useState<ImageProcessingResult | null>(null);
  const [activeTab, setActiveTab] = useState<'elements' | 'themes' | 'templates' | 'projects'>('elements');
  const [projectName, setProjectName] = useState('未命名项目');
  const canvasEditorRef = useRef<CanvasEditorRef>(null);

  useEffect(() => {
    const initData = async () => {
      try {
        await initDefaultData();
        const themes = await colorThemeDB.getAll();
        if (themes.length > 0) {
          setColorThemes(themes);
          setSelectedColorTheme(themes[0]);
        }
        
        const savedTemplates = await templateDB.getAll();
        setTemplates(savedTemplates);
        
        const savedProjects = await projectDB.getAll();
        setProjects(savedProjects);
      } catch (error) {
        console.error('Failed to initialize data:', error);
      }
    };
    
    initData();
  }, []);

  const selectedElement = elements.find(el => el.id === selectedElementId) || null;

  const handleElementsChange = useCallback((newElements: CanvasElement[]) => {
    setElements(newElements);
  }, []);

  const handleSelectElement = useCallback((id: string | null) => {
    setSelectedElementId(id);
  }, []);

  const handleUpdateElement = useCallback((updates: Partial<CanvasElement>) => {
    if (!selectedElementId) return;
    
    const updatedElements = elements.map(el => {
      if (el.id === selectedElementId) {
        return { ...el, ...updates };
      }
      return el;
    });
    
    setElements(updatedElements);
  }, [elements, selectedElementId]);

  const handleColorThemeSelect = useCallback((theme: ColorTheme) => {
    setSelectedColorTheme(theme);
    setBackgroundColor(theme.background);
    
    const updatedElements = elements.map(el => {
      if (el.type === 'text') {
        return { ...el, color: theme.textPrimary };
      }
      if (el.type === 'rectangle' || el.type === 'circle' || el.type === 'triangle') {
        return { ...el, fill: theme.primary };
      }
      return el;
    });
    
    setElements(updatedElements);
  }, [elements]);

  const handleImageUpload = useCallback((src: string) => {
    const img = new Image();
    
    if (!src.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    
    img.onload = () => {
      const aspectRatio = img.width / img.height;
      let displayWidth = 300;
      let displayHeight = displayWidth / aspectRatio;

      if (displayHeight > 300) {
        displayHeight = 300;
        displayWidth = displayHeight * aspectRatio;
      }

      const newElement: CanvasElement = {
        id: generateId(),
        type: 'image',
        src,
        x: (canvasWidth - displayWidth) / 2,
        y: (canvasHeight - displayHeight) / 2,
        width: displayWidth,
        height: displayHeight,
        rotation: 0,
        opacity: 1,
      };

      setElements(prev => [...prev, newElement]);
      setSelectedElementId(newElement.id);
    };

    img.src = src;
  }, [canvasWidth, canvasHeight]);

  const handleImageProcess = useCallback((result: ImageProcessingResult) => {
    setImageProcessingResult(result);
    
    if (result.dominantColors && result.dominantColors.length > 0) {
      console.log('Dominant colors:', result.dominantColors);
    }
  }, []);

  const handleExportAsPNG = useCallback(async () => {
    if (!canvasEditorRef.current) return;

    try {
      const dataUrl = await canvasEditorRef.current.exportAsImage('png');
      const link = document.createElement('a');
      link.download = `寻狗启事_${Date.now()}.png`;
      link.href = dataUrl;
      link.click();
    } catch (error) {
      console.error('导出 PNG 失败:', error);
      alert('导出失败，请重试');
    }
  }, []);

  const handleExportAsJPEG = useCallback(async () => {
    if (!canvasEditorRef.current) return;

    try {
      const dataUrl = await canvasEditorRef.current.exportAsImage('jpeg', 0.95);
      const link = document.createElement('a');
      link.download = `寻狗启事_${Date.now()}.jpg`;
      link.href = dataUrl;
      link.click();
    } catch (error) {
      console.error('导出 JPEG 失败:', error);
      alert('导出失败，请重试');
    }
  }, []);

  const handleSaveProject = useCallback(async () => {
    const project: Project = {
      id: generateId(),
      name: projectName,
      width: canvasWidth,
      height: canvasHeight,
      backgroundColor,
      elements,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    try {
      await projectDB.add(project);
      const updatedProjects = await projectDB.getAll();
      setProjects(updatedProjects);
      alert('项目保存成功！');
    } catch (error) {
      console.error('Failed to save project:', error);
      alert('保存失败，请重试');
    }
  }, [projectName, canvasWidth, canvasHeight, backgroundColor, elements]);

  const handleLoadProject = useCallback((project: Project) => {
    setCanvasWidth(project.width);
    setCanvasHeight(project.height);
    setBackgroundColor(project.backgroundColor);
    setElements(project.elements);
    setSelectedElementId(null);
    setProjectName(project.name);
  }, []);

  const handleDeleteProject = useCallback(async (projectId: string) => {
    if (!confirm('确定要删除这个项目吗？')) return;
    
    try {
      await projectDB.delete(projectId);
      const updatedProjects = await projectDB.getAll();
      setProjects(updatedProjects);
    } catch (error) {
      console.error('Failed to delete project:', error);
    }
  }, []);

  const handleToggleEmergencyMode = useCallback(() => {
    const newMode = !isEmergencyMode;
    setIsEmergencyMode(newMode);
    
    if (newMode) {
      const emergencyTheme = colorThemes.find(t => t.id === 'theme-red-alert');
      if (emergencyTheme) {
        handleColorThemeSelect(emergencyTheme);
      }
      
      const hasTitle = elements.some(el => el.type === 'text' && el.content.includes('寻'));
      if (!hasTitle) {
        const titleElement: CanvasElement = {
          id: generateId(),
          type: 'text',
          content: '紧急寻狗启事',
          x: canvasWidth / 2 - 150,
          y: 30,
          fontSize: 48,
          fontFamily: 'Arial, sans-serif',
          fontWeight: 'bold',
          color: '#e53935',
          textAlign: 'center',
          lineHeight: 1.2,
          maxWidth: 300,
          rotation: 0,
        };
        
        setElements(prev => [...prev, titleElement]);
      }
    }
  }, [isEmergencyMode, colorThemes, handleColorThemeSelect, elements, canvasWidth]);

  const handleAddDefaultElements = useCallback(() => {
    const now = Date.now();
    
    const titleElement: CanvasElement = {
      id: generateId(),
      type: 'text',
      content: '寻狗启事',
      x: canvasWidth / 2 - 150,
      y: 30,
      fontSize: 48,
      fontFamily: 'Arial, sans-serif',
      fontWeight: 'bold',
      color: selectedColorTheme?.textPrimary || '#333333',
      textAlign: 'center',
      lineHeight: 1.2,
      maxWidth: 300,
      rotation: 0,
    };

    const descriptionElement: CanvasElement = {
      id: generateId(),
      type: 'text',
      content: '狗狗信息：\n姓名：\n品种：\n颜色：\n走失时间：\n走失地点：\n\n联系方式：',
      x: 450,
      y: 150,
      fontSize: 18,
      fontFamily: 'Arial, sans-serif',
      fontWeight: 'normal',
      color: selectedColorTheme?.textPrimary || '#333333',
      textAlign: 'left',
      lineHeight: 1.5,
      maxWidth: 300,
      rotation: 0,
    };

    const backgroundElement: CanvasElement = {
      id: generateId(),
      type: 'rectangle',
      x: 20,
      y: 20,
      width: canvasWidth - 40,
      height: canvasHeight - 40,
      fill: selectedColorTheme?.secondary || '#f5f5f5',
      stroke: selectedColorTheme?.primary || '#333',
      strokeWidth: 3,
      rotation: 0,
      opacity: 1,
    };

    setElements([backgroundElement, titleElement, descriptionElement]);
  }, [canvasWidth, canvasHeight, selectedColorTheme]);

  const handleClearCanvas = useCallback(() => {
    if (confirm('确定要清空画布吗？')) {
      setElements([]);
      setSelectedElementId(null);
    }
  }, []);

  return (
    <div className="app" style={{ minHeight: '100vh', backgroundColor: '#f5f5f5' }}>
      <header
        style={{
          backgroundColor: isEmergencyMode ? '#e53935' : '#2196f3',
          color: 'white',
          padding: '12px 24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <h1 style={{ fontSize: '20px', fontWeight: 'bold', margin: 0 }}>
            🐾 PawPoster - 寻宠海报生成器
          </h1>
          
          {isEmergencyMode && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                backgroundColor: 'rgba(255,255,255,0.2)',
                padding: '4px 12px',
                borderRadius: '4px',
                animation: 'pulse 1s infinite',
              }}
            >
              <AlertTriangle size={16} />
              <span style={{ fontSize: '14px', fontWeight: 'bold' }}>紧急模式</span>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <input
            type="text"
            value={projectName}
            onChange={(e) => setProjectName(e.target.value)}
            style={{
              padding: '6px 12px',
              border: 'none',
              borderRadius: '4px',
              fontSize: '14px',
              backgroundColor: 'rgba(255,255,255,0.2)',
              color: 'white',
            }}
          />
          
          <button
            onClick={handleToggleEmergencyMode}
            style={{
              padding: '8px 16px',
              backgroundColor: isEmergencyMode ? 'rgba(255,255,255,0.2)' : '#ff9800',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: '500',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <AlertTriangle size={16} />
            {isEmergencyMode ? '退出紧急模式' : '开启紧急模式'}
          </button>

          <button
            onClick={handleSaveProject}
            style={{
              padding: '8px 16px',
              backgroundColor: 'rgba(255,255,255,0.2)',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: '500',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <Save size={16} />
            保存项目
          </button>

          <button
            onClick={handleExportAsPNG}
            style={{
              padding: '8px 16px',
              backgroundColor: '#4caf50',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: '500',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <Download size={16} />
            导出 PNG
          </button>

          <button
            onClick={handleExportAsJPEG}
            style={{
              padding: '8px 16px',
              backgroundColor: '#ff9800',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '14px',
              fontWeight: '500',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <Download size={16} />
            导出 JPEG
          </button>
        </div>
      </header>

      <div style={{ display: 'flex', minHeight: 'calc(100vh - 60px)' }}>
        <aside
          style={{
            width: '280px',
            backgroundColor: 'white',
            borderRight: '1px solid #ddd',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div
            style={{
              display: 'flex',
              borderBottom: '1px solid #ddd',
            }}
          >
            <button
              onClick={() => setActiveTab('elements')}
              style={{
                flex: 1,
                padding: '12px',
                border: 'none',
                backgroundColor: activeTab === 'elements' ? '#e3f2fd' : 'transparent',
                color: activeTab === 'elements' ? '#1976d2' : '#666',
                cursor: 'pointer',
                fontSize: '13px',
                fontWeight: '500',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '4px',
              }}
            >
              <FileText size={16} />
              元素
            </button>
            <button
              onClick={() => setActiveTab('themes')}
              style={{
                flex: 1,
                padding: '12px',
                border: 'none',
                backgroundColor: activeTab === 'themes' ? '#e3f2fd' : 'transparent',
                color: activeTab === 'themes' ? '#1976d2' : '#666',
                cursor: 'pointer',
                fontSize: '13px',
                fontWeight: '500',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '4px',
              }}
            >
              <Palette size={16} />
              主题
            </button>
            <button
              onClick={() => setActiveTab('projects')}
              style={{
                flex: 1,
                padding: '12px',
                border: 'none',
                backgroundColor: activeTab === 'projects' ? '#e3f2fd' : 'transparent',
                color: activeTab === 'projects' ? '#1976d2' : '#666',
                cursor: 'pointer',
                fontSize: '13px',
                fontWeight: '500',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '4px',
              }}
            >
              <Clock size={16} />
              项目
            </button>
          </div>

          <div style={{ padding: '16px', overflowY: 'auto', flex: 1 }}>
            {activeTab === 'elements' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div>
                  <h3
                    style={{
                      fontSize: '14px',
                      fontWeight: '600',
                      marginBottom: '8px',
                      color: '#333',
                    }}
                  >
                    快捷模板
                  </h3>
                  <button
                    onClick={handleAddDefaultElements}
                    style={{
                      width: '100%',
                      padding: '10px',
                      backgroundColor: '#2196f3',
                      color: 'white',
                      border: 'none',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      fontSize: '14px',
                      fontWeight: '500',
                    }}
                  >
                    加载寻狗启事模板
                  </button>
                </div>

                <div>
                  <h3
                    style={{
                      fontSize: '14px',
                      fontWeight: '600',
                      marginBottom: '8px',
                      color: '#333',
                    }}
                  >
                    上传图片
                  </h3>
                  <ImageUploader
                    onImageUpload={handleImageUpload}
                    label="上传狗狗照片"
                  />
                </div>

                <div>
                  <h3
                    style={{
                      fontSize: '14px',
                      fontWeight: '600',
                      marginBottom: '8px',
                      color: '#333',
                    }}
                  >
                    画布设置
                  </h3>
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        gap: '8px',
                      }}
                    >
                      <div style={{ flex: 1 }}>
                        <label style={{ fontSize: '12px', color: '#666' }}>宽度</label>
                        <input
                          type="number"
                          value={canvasWidth}
                          onChange={(e) => setCanvasWidth(parseInt(e.target.value) || 800)}
                          style={{
                            width: '100%',
                            padding: '6px',
                            border: '1px solid #ddd',
                            borderRadius: '4px',
                            fontSize: '13px',
                          }}
                        />
                      </div>
                      <div style={{ flex: 1 }}>
                        <label style={{ fontSize: '12px', color: '#666' }}>高度</label>
                        <input
                          type="number"
                          value={canvasHeight}
                          onChange={(e) => setCanvasHeight(parseInt(e.target.value) || 600)}
                          style={{
                            width: '100%',
                            padding: '6px',
                            border: '1px solid #ddd',
                            borderRadius: '4px',
                            fontSize: '13px',
                          }}
                        />
                      </div>
                    </div>
                    <div>
                      <label style={{ fontSize: '12px', color: '#666' }}>背景颜色</label>
                      <input
                        type="color"
                        value={backgroundColor}
                        onChange={(e) => setBackgroundColor(e.target.value)}
                        style={{
                          width: '100%',
                          height: '36px',
                          border: '1px solid #ddd',
                          borderRadius: '4px',
                          cursor: 'pointer',
                        }}
                      />
                    </div>
                  </div>
                </div>

                <button
                  onClick={handleClearCanvas}
                  style={{
                    padding: '8px',
                    backgroundColor: '#f44336',
                    color: 'white',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '14px',
                    fontWeight: '500',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '4px',
                  }}
                >
                  <Trash2 size={16} />
                  清空画布
                </button>
              </div>
            )}

            {activeTab === 'themes' && (
              <ColorThemeSelector
                themes={colorThemes}
                selectedThemeId={selectedColorTheme?.id || null}
                onSelectTheme={handleColorThemeSelect}
              />
            )}

            {activeTab === 'projects' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <h3
                  style={{
                    fontSize: '14px',
                    fontWeight: '600',
                    marginBottom: '8px',
                    color: '#333',
                  }}
                >
                  已保存的项目
                </h3>
                
                {projects.length === 0 ? (
                  <p style={{ fontSize: '13px', color: '#666' }}>
                    暂无保存的项目
                  </p>
                ) : (
                  projects.map((project) => (
                    <div
                      key={project.id}
                      style={{
                        padding: '10px',
                        border: '1px solid #ddd',
                        borderRadius: '6px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <div>
                        <p style={{ fontSize: '13px', fontWeight: '500', margin: 0 }}>
                          {project.name}
                        </p>
                        <p style={{ fontSize: '11px', color: '#666', margin: 0 }}>
                          {project.width} × {project.height}
                        </p>
                      </div>
                      <div style={{ display: 'flex', gap: '4px' }}>
                        <button
                          onClick={() => handleLoadProject(project)}
                          style={{
                            padding: '4px 8px',
                            backgroundColor: '#2196f3',
                            color: 'white',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontSize: '12px',
                          }}
                        >
                          加载
                        </button>
                        <button
                          onClick={() => handleDeleteProject(project.id)}
                          style={{
                            padding: '4px 8px',
                            backgroundColor: '#f44336',
                            color: 'white',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontSize: '12px',
                          }}
                        >
                          删除
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </aside>

        <main style={{ flex: 1, padding: '24px', overflow: 'auto' }}>
          <div
            style={{
              backgroundColor: 'white',
              borderRadius: '8px',
              boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
              padding: '20px',
              display: 'inline-block',
            }}
          >
            <CanvasEditor
              ref={canvasEditorRef}
              width={canvasWidth}
              height={canvasHeight}
              backgroundColor={backgroundColor}
              elements={elements}
              selectedElementId={selectedElementId}
              onElementsChange={handleElementsChange}
              onSelectElement={handleSelectElement}
              colorTheme={selectedColorTheme || undefined}
              onImageProcess={handleImageProcess}
            />
          </div>

          {imageProcessingResult && imageProcessingResult.dominantColors && (
            <div
              style={{
                marginTop: '16px',
                backgroundColor: 'white',
                borderRadius: '8px',
                padding: '16px',
                boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                maxWidth: 'fit-content',
              }}
            >
              <h4 style={{ fontSize: '13px', margin: '0 0 8px 0', color: '#333' }}>
                图片主色调
              </h4>
              <div style={{ display: 'flex', gap: '8px' }}>
                {imageProcessingResult.dominantColors.map((color, index) => (
                  <div
                    key={index}
                    style={{
                      width: '40px',
                      height: '40px',
                      backgroundColor: color,
                      borderRadius: '4px',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                    }}
                    title={color}
                  />
                ))}
              </div>
            </div>
          )}
        </main>

        <aside
          style={{
            width: '300px',
            backgroundColor: 'white',
            borderLeft: '1px solid #ddd',
            padding: '16px',
            overflowY: 'auto',
          }}
        >
          <PropertyPanel
            selectedElement={selectedElement}
            onUpdateElement={handleUpdateElement}
            colorThemes={selectedColorTheme ? [selectedColorTheme.primary, selectedColorTheme.textPrimary] : []}
          />

          {elements.length > 0 && (
            <div
              style={{
                marginTop: '16px',
                backgroundColor: '#fafafa',
                borderRadius: '8px',
                padding: '12px',
              }}
            >
              <h3
                style={{
                  fontSize: '14px',
                  fontWeight: '600',
                  marginBottom: '8px',
                  color: '#333',
                }}
              >
                图层面板
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                {elements.map((element, index) => (
                  <div
                    key={element.id}
                    onClick={() => setSelectedElementId(element.id)}
                    style={{
                      padding: '8px',
                      backgroundColor: selectedElementId === element.id ? '#e3f2fd' : 'white',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      fontSize: '12px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    <span
                      style={{
                        width: '8px',
                        height: '8px',
                        borderRadius: '50%',
                        backgroundColor: selectedElementId === element.id ? '#2196f3' : '#ddd',
                      }}
                    />
                    <span>
                      {index + 1}. {element.type === 'text' ? '文字' : element.type === 'image' ? '图片' : element.type}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.7; }
        }
        
        * {
          box-sizing: border-box;
        }
        
        body {
          margin: 0;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen,
            Ubuntu, Cantarell, 'Fira Sans', 'Droid Sans', 'Helvetica Neue', sans-serif;
        }
        
        button:hover {
          opacity: 0.9;
        }
        
        button:active {
          transform: scale(0.98);
        }
        
        input:focus, select:focus, textarea:focus {
          outline: none;
          border-color: #2196f3 !important;
        }
      `}</style>
    </div>
  );
}

export default App;
