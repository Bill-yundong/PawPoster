import React from 'react';
import { ColorTheme } from '../types';

interface ColorThemeSelectorProps {
  themes: ColorTheme[];
  selectedThemeId: string | null;
  onSelectTheme: (theme: ColorTheme) => void;
}

export const ColorThemeSelector: React.FC<ColorThemeSelectorProps> = ({
  themes,
  selectedThemeId,
  onSelectTheme,
}) => {
  return (
    <div className="color-theme-selector">
      <h3 style={{ fontSize: '14px', marginBottom: '10px', color: '#333' }}>
        颜色主题
      </h3>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, 1fr)',
          gap: '8px',
        }}
      >
        {themes.map((theme) => (
          <button
            key={theme.id}
            onClick={() => onSelectTheme(theme)}
            style={{
              padding: '10px',
              border: selectedThemeId === theme.id ? '2px solid #0078d4' : '1px solid #ddd',
              borderRadius: '6px',
              backgroundColor: 'white',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = '#0078d4';
            }}
            onMouseLeave={(e) => {
              if (selectedThemeId !== theme.id) {
                e.currentTarget.style.borderColor = '#ddd';
              }
            }}
          >
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  gap: '2px',
                  marginBottom: '4px',
                }}
              >
                <div
                  style={{
                    width: '100%',
                    height: '8px',
                    backgroundColor: theme.primary,
                    borderRadius: '2px',
                  }}
                />
                <div
                  style={{
                    width: '100%',
                    height: '8px',
                    backgroundColor: theme.secondary,
                    borderRadius: '2px',
                  }}
                />
                <div
                  style={{
                    width: '100%',
                    height: '8px',
                    backgroundColor: theme.accent,
                    borderRadius: '2px',
                  }}
                />
              </div>
              <span style={{ fontSize: '12px', color: '#333', fontWeight: '500' }}>
                {theme.name}
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
