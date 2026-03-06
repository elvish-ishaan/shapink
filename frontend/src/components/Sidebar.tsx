import React from 'react';
import { Bold, Italic, ChevronLeft, ChevronRight, Type, Paintbrush } from 'lucide-react';

export interface TextStyleOptions {
  fontSize: number;
  fontFamily: string;
  fontColor: string;
  isBold: boolean;
  isItalic: boolean;
}

interface SidebarProps {
  isOpen: boolean;
  onToggle: () => void;
  selectedShapeId: string | null;
  isTextSelected: boolean;
  textOptions: TextStyleOptions;
  onTextOptionsChange: (options: Partial<TextStyleOptions>) => void;
}

const fontFamilies = [
  { name: 'Arial', value: 'Arial, sans-serif' },
  { name: 'Times New Roman', value: 'Times New Roman, serif' },
  { name: 'Courier New', value: 'Courier New, monospace' },
  { name: 'Georgia', value: 'Georgia, serif' },
  { name: 'Verdana', value: 'Verdana, sans-serif' },
];

const fontSizes = [8, 10, 12, 14, 16, 18, 20, 24, 28, 32, 36, 48, 64];

const colorOptions = [
  { name: 'Black', value: '#000000' },
  { name: 'Red', value: '#FF0000' },
  { name: 'Green', value: '#008000' },
  { name: 'Blue', value: '#0000FF' },
  { name: 'Yellow', value: '#FFFF00' },
  { name: 'Purple', value: '#800080' },
  { name: 'Orange', value: '#FFA500' },
  { name: 'Pink', value: '#FFC0CB' },
  { name: 'Gray', value: '#808080' },
];

const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  onToggle,
  isTextSelected,
  textOptions,
  onTextOptionsChange,
}) => {
  return (
    <div
      className={`fixed top-0 right-0 h-full bg-white shadow-lg transition-all duration-300 z-20 ${
        isOpen ? 'w-64' : 'w-12'
      }`}
      style={{ boxShadow: '0 0 15px rgba(0,0,0,0.1)' }}
    >
      <div className="flex flex-col h-full">
        <button
          onClick={onToggle}
          className="p-2 self-start hover:bg-gray-100 rounded-br-lg m-1 bg-white"
          title={isOpen ? 'Close Sidebar' : 'Open Sidebar'}
          style={{ boxShadow: isOpen ? 'none' : '0 2px 5px rgba(0,0,0,0.1)' }}
        >
          {isOpen ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
        </button>

        {isOpen && (
          <div className="p-4 flex-1 overflow-auto">
            <h2 className="text-lg font-semibold flex items-center gap-2 mb-4">
              <Type size={18} /> Text Styling
            </h2>

            {!isTextSelected ? (
              <p className="text-gray-500 text-sm">
                Select a text element to edit its style
              </p>
            ) : (
              <>
                <div className="mb-4">
                  <label className="block text-sm font-medium mb-1">Font Family</label>
                  <select
                    className="w-full p-2 border rounded"
                    value={textOptions.fontFamily}
                    onChange={(e) => onTextOptionsChange({ fontFamily: e.target.value })}
                  >
                    {fontFamilies.map((font) => (
                      <option key={font.name} value={font.value}>
                        {font.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="mb-4">
                  <label className="block text-sm font-medium mb-1">Font Size</label>
                  <select
                    className="w-full p-2 border rounded"
                    value={textOptions.fontSize}
                    onChange={(e) => onTextOptionsChange({ fontSize: Number(e.target.value) })}
                  >
                    {fontSizes.map((size) => (
                      <option key={size} value={size}>
                        {size}px
                      </option>
                    ))}
                  </select>
                </div>

                <div className="mb-4">
                  <label className="block text-sm font-medium mb-1">Text Color</label>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {colorOptions.map((color) => (
                      <button
                        key={color.name}
                        className={`w-7 h-7 rounded-full border ${
                          textOptions.fontColor === color.value
                            ? 'ring-2 ring-blue-500 ring-offset-1'
                            : ''
                        }`}
                        style={{ backgroundColor: color.value }}
                        title={color.name}
                        onClick={() => onTextOptionsChange({ fontColor: color.value })}
                      />
                    ))}
                  </div>
                </div>

                <div className="mb-4">
                  <label className="block text-sm font-medium mb-1">Text Style</label>
                  <div className="flex gap-2">
                    <button
                      className={`p-2 rounded ${
                        textOptions.isBold ? 'bg-blue-100 text-blue-700' : 'bg-gray-100'
                      }`}
                      onClick={() => onTextOptionsChange({ isBold: !textOptions.isBold })}
                      title="Bold"
                    >
                      <Bold size={16} />
                    </button>
                    <button
                      className={`p-2 rounded ${
                        textOptions.isItalic ? 'bg-blue-100 text-blue-700' : 'bg-gray-100'
                      }`}
                      onClick={() => onTextOptionsChange({ isItalic: !textOptions.isItalic })}
                      title="Italic"
                    >
                      <Italic size={16} />
                    </button>
                  </div>
                </div>
              </>
            )}

            <div className="border-t pt-4 mt-4">
              <h3 className="text-sm font-medium flex items-center gap-2 mb-2">
                <Paintbrush size={16} /> Custom Styles
              </h3>
              <p className="text-gray-500 text-xs">
                Apply custom styling to your text elements for creative designs
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Sidebar; 