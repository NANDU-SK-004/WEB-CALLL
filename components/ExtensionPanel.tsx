import React, { useState, useRef, useEffect } from 'react';
import { Settings, MessageSquare, Hand, Sparkles, X, Move, Download, Moon, Sun, Type, Volume2 } from 'lucide-react';
import { TranscriptSegment, GestureEvent, AppSettings, ExtensionTab } from '../types';

interface ExtensionPanelProps {
  transcripts: TranscriptSegment[];
  gestures: GestureEvent[];
  settings: AppSettings;
  onSettingsChange: (newSettings: AppSettings) => void;
  onExport: () => void;
  geminiInsight: string;
  isProcessingAI: boolean;
  onTriggerAI: () => void;
}

export const ExtensionPanel: React.FC<ExtensionPanelProps> = ({
  transcripts,
  gestures,
  settings,
  onSettingsChange,
  onExport,
  geminiInsight,
  isProcessingAI,
  onTriggerAI
}) => {
  const [activeTab, setActiveTab] = useState<ExtensionTab>(ExtensionTab.TRANSCRIPT);
  const [position, setPosition] = useState({ x: 20, y: 20 });
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef<{ startX: number; startY: number; initialX: number; initialY: number } | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll transcript
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [transcripts]);

  const handleDragStart = (e: React.MouseEvent) => {
    setIsDragging(true);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      initialX: position.x,
      initialY: position.y
    };
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (isDragging && dragRef.current) {
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
      setPosition({
        x: Math.max(0, dragRef.current.initialX + dx),
        y: Math.max(0, dragRef.current.initialY + dy)
      });
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    dragRef.current = null;
  };

  useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging]);

  const getFontSizeClass = () => {
    switch (settings.fontSize) {
      case 'small': return 'text-xs';
      case 'large': return 'text-lg';
      default: return 'text-sm';
    }
  };

  const renderContent = () => {
    switch (activeTab) {
      case ExtensionTab.TRANSCRIPT:
        return (
          <div className="flex flex-col h-full">
            <div className="flex justify-between items-center mb-2 px-1">
                <span className="text-xs text-gray-400 font-medium">Live Captions ({settings.language})</span>
                <button onClick={onExport} className="text-xs flex items-center gap-1 text-blue-400 hover:text-blue-300">
                    <Download size={12} /> Export
                </button>
            </div>
            <div ref={scrollRef} className={`flex-1 overflow-y-auto custom-scrollbar space-y-3 pr-2 ${getFontSizeClass()}`}>
              {transcripts.length === 0 ? (
                <div className="text-center text-gray-500 mt-10 italic">Waiting for speech...</div>
              ) : (
                transcripts.map((t) => (
                  <div key={t.id} className={`p-2 rounded-lg ${settings.highContrast ? 'bg-black border border-white' : 'bg-gray-800/50'}`}>
                    <div className="flex justify-between items-baseline mb-1">
                        <span className={`font-bold ${settings.highContrast ? 'text-yellow-400' : 'text-blue-400'}`}>{t.speaker}</span>
                        <span className="text-xs text-gray-500">{t.timestamp}</span>
                    </div>
                    <p className={`${settings.highContrast ? 'text-white' : 'text-gray-200'} ${t.isFinal ? '' : 'italic opacity-70'}`}>
                      {t.text}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        );
      
      case ExtensionTab.GESTURES:
        return (
          <div className="flex flex-col h-full space-y-4 overflow-y-auto custom-scrollbar">
            <div className="bg-gray-800/80 p-4 rounded-xl text-center border border-gray-700">
                <p className="text-gray-400 text-sm mb-2">Last Detected Gesture</p>
                {gestures.length > 0 ? (
                    <div className="animate-pulse">
                         <div className="text-4xl mb-2">
                            {gestures[0].type === 'THUMBS_UP' ? '👍' : 
                             gestures[0].type === 'RAISED_HAND' ? '✋' : 
                             gestures[0].type === 'OK_SIGN' ? '👌' : '❓'}
                         </div>
                         <h3 className="text-xl font-bold text-white">{gestures[0].meaning}</h3>
                         <span className="text-xs text-gray-500">Confidence: {(gestures[0].confidence * 100).toFixed(0)}%</span>
                    </div>
                ) : (
                    <div className="py-4 text-gray-500">No active gestures detected</div>
                )}
            </div>
            
            <div className="space-y-2">
                <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">History</h4>
                {gestures.slice(0, 5).map(g => (
                    <div key={g.id} className="flex items-center gap-3 p-2 bg-gray-800/40 rounded border-l-2 border-purple-500">
                        <span className="text-lg">
                            {g.type === 'THUMBS_UP' ? '👍' : g.type === 'RAISED_HAND' ? '✋' : g.type === 'OK_SIGN' ? '👌' : '❓'}
                        </span>
                        <div>
                            <p className="text-sm font-medium">{g.meaning}</p>
                            <p className="text-xs text-gray-500">{g.timestamp}</p>
                        </div>
                    </div>
                ))}
            </div>
          </div>
        );

      case ExtensionTab.AI_INSIGHTS:
        return (
            <div className="flex flex-col h-full">
                <div className="bg-gradient-to-r from-blue-900/40 to-purple-900/40 p-4 rounded-xl border border-blue-500/30 mb-4">
                    <h3 className="text-sm font-semibold text-blue-300 mb-2 flex items-center gap-2">
                        <Sparkles size={14} /> Gemini Assistant
                    </h3>
                    <p className="text-sm text-gray-200 leading-relaxed">
                        {isProcessingAI ? (
                            <span className="animate-pulse">Analyzing conversation context...</span>
                        ) : geminiInsight ? (
                            JSON.parse(geminiInsight)?.summary || geminiInsight
                        ) : (
                            "Click analyze to get a summary of the current conversation context."
                        )}
                    </p>
                </div>
                <button 
                    onClick={onTriggerAI}
                    disabled={isProcessingAI}
                    className="w-full py-2 px-4 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700 rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
                >
                    {isProcessingAI ? 'Thinking...' : 'Analyze Context'}
                </button>
            </div>
        );

      case ExtensionTab.SETTINGS:
        return (
            <div className="space-y-6">
                <div>
                    <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider block mb-3">Appearance</label>
                    <div className="space-y-3">
                         <div className="flex items-center justify-between">
                            <span className="text-sm">High Contrast</span>
                            <button 
                                onClick={() => onSettingsChange({...settings, highContrast: !settings.highContrast})}
                                className={`w-10 h-5 rounded-full relative transition-colors ${settings.highContrast ? 'bg-green-500' : 'bg-gray-600'}`}
                            >
                                <span className={`absolute top-1 left-1 w-3 h-3 bg-white rounded-full transition-transform ${settings.highContrast ? 'translate-x-5' : ''}`} />
                            </button>
                         </div>
                         <div className="flex items-center justify-between">
                             <span className="text-sm flex items-center gap-2"><Type size={14}/> Font Size</span>
                             <select 
                                value={settings.fontSize}
                                onChange={(e) => onSettingsChange({...settings, fontSize: e.target.value as any})}
                                className="bg-gray-800 border border-gray-600 rounded px-2 py-1 text-xs"
                             >
                                 <option value="small">Small</option>
                                 <option value="medium">Medium</option>
                                 <option value="large">Large</option>
                             </select>
                         </div>
                    </div>
                </div>

                <div>
                    <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider block mb-3">Features</label>
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="text-sm">Gesture Recognition</span>
                            <button 
                                onClick={() => onSettingsChange({...settings, gestureEnabled: !settings.gestureEnabled})}
                                className={`w-10 h-5 rounded-full relative transition-colors ${settings.gestureEnabled ? 'bg-blue-500' : 'bg-gray-600'}`}
                            >
                                <span className={`absolute top-1 left-1 w-3 h-3 bg-white rounded-full transition-transform ${settings.gestureEnabled ? 'translate-x-5' : ''}`} />
                            </button>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-sm flex items-center gap-2"><Volume2 size={14}/> Text-to-Speech</span>
                            <button 
                                onClick={() => onSettingsChange({...settings, ttsEnabled: !settings.ttsEnabled})}
                                className={`w-10 h-5 rounded-full relative transition-colors ${settings.ttsEnabled ? 'bg-blue-500' : 'bg-gray-600'}`}
                            >
                                <span className={`absolute top-1 left-1 w-3 h-3 bg-white rounded-full transition-transform ${settings.ttsEnabled ? 'translate-x-5' : ''}`} />
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        );
    }
  };

  return (
    <div 
      className={`fixed rounded-xl shadow-2xl backdrop-blur-md overflow-hidden flex flex-col transition-all duration-200 border border-white/10 ${settings.highContrast ? 'bg-black border-2 border-yellow-400' : 'bg-gray-900/90'}`}
      style={{ 
        left: position.x, 
        top: position.y, 
        width: '320px', 
        height: '500px',
        zIndex: 9999
      }}
    >
      {/* Header / Drag Handle */}
      <div 
        onMouseDown={handleDragStart}
        className={`px-4 py-3 flex justify-between items-center cursor-move select-none ${settings.highContrast ? 'bg-gray-900' : 'bg-white/5'}`}
      >
        <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
            <span className="font-semibold text-sm">Meet Accessibility</span>
        </div>
        <Move size={14} className="text-gray-400" />
      </div>

      {/* Tabs */}
      <div className="flex border-b border-white/10">
        <button 
            onClick={() => setActiveTab(ExtensionTab.TRANSCRIPT)}
            className={`flex-1 py-3 flex justify-center items-center hover:bg-white/5 transition-colors ${activeTab === ExtensionTab.TRANSCRIPT ? 'text-blue-400 border-b-2 border-blue-400' : 'text-gray-400'}`}
        >
            <MessageSquare size={18} />
        </button>
        <button 
            onClick={() => setActiveTab(ExtensionTab.GESTURES)}
            className={`flex-1 py-3 flex justify-center items-center hover:bg-white/5 transition-colors ${activeTab === ExtensionTab.GESTURES ? 'text-purple-400 border-b-2 border-purple-400' : 'text-gray-400'}`}
        >
            <Hand size={18} />
        </button>
        <button 
            onClick={() => setActiveTab(ExtensionTab.AI_INSIGHTS)}
            className={`flex-1 py-3 flex justify-center items-center hover:bg-white/5 transition-colors ${activeTab === ExtensionTab.AI_INSIGHTS ? 'text-amber-400 border-b-2 border-amber-400' : 'text-gray-400'}`}
        >
            <Sparkles size={18} />
        </button>
        <button 
            onClick={() => setActiveTab(ExtensionTab.SETTINGS)}
            className={`flex-1 py-3 flex justify-center items-center hover:bg-white/5 transition-colors ${activeTab === ExtensionTab.SETTINGS ? 'text-gray-200 border-b-2 border-gray-200' : 'text-gray-400'}`}
        >
            <Settings size={18} />
        </button>
      </div>

      {/* Content Area */}
      <div className="flex-1 p-4 overflow-hidden relative">
          {renderContent()}
      </div>
    </div>
  );
};