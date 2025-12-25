
import React, { useState } from 'react';
import { GameState } from '../types';

interface InteractionPanelProps {
  state: GameState;
  onAction: (text: string) => void;
}

export const InteractionPanel: React.FC<InteractionPanelProps> = ({ state, onAction }) => {
  const [activeTab, setActiveTab] = useState<'move' | 'question' | 'accuse'>('move');
  const [selectedSuspect, setSelectedSuspect] = useState('');
  const [queryTopic, setQueryTopic] = useState('');
  const [accusalLogic, setAccusalLogic] = useState('');
  const [isTransitioning, setIsTransitioning] = useState(false);

  const locations = state.matrix?.map || [];
  const suspects = state.matrix?.suspects.map(s => s.name) || [];

  const handleMove = (loc: string) => {
    if (state.currentLocation === loc) return;
    setIsTransitioning(true);
    setTimeout(() => {
      onAction(`[移动] 前往 ${loc}`);
      setIsTransitioning(false);
    }, 400);
  };

  const handleQuestion = () => {
    if (selectedSuspect && queryTopic) {
      onAction(`审讯 ${selectedSuspect}：询问关于 ${queryTopic} 的事。`);
      setQueryTopic('');
    }
  };

  return (
    <div className="bg-slate-900 border-t border-slate-800 p-4 shadow-inner relative overflow-hidden">
      {isTransitioning && (
        <div className="absolute inset-0 bg-amber-500/10 z-50 animate-pulse pointer-events-none border-t-2 border-amber-500/50" />
      )}

      <div className="flex gap-2 mb-4 bg-slate-950 p-1 rounded-xl border border-slate-800">
        <button 
          onClick={() => setActiveTab('move')} 
          className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all duration-300 ${activeTab === 'move' ? 'bg-amber-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
        >
          <i className="fas fa-shoe-prints mr-2"></i>前往搜证
        </button>
        <button 
          onClick={() => setActiveTab('question')} 
          className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all duration-300 ${activeTab === 'question' ? 'bg-amber-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
        >
          <i className="fas fa-user-secret mr-2"></i>审讯嫌疑人
        </button>
        <button 
          onClick={() => setActiveTab('accuse')} 
          className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all duration-300 ${activeTab === 'accuse' ? 'bg-red-700 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
        >
          <i className="fas fa-gavel mr-2"></i>最终指控
        </button>
      </div>

      <div className="min-h-[160px] flex flex-col justify-center">
        {activeTab === 'move' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 animate-in slide-in-from-bottom-4 duration-500">
            {locations.map((loc, i) => {
              const isActive = state.currentLocation === loc.locationName;
              return (
                <button 
                  key={i} 
                  onClick={() => handleMove(loc.locationName)}
                  disabled={isActive || isTransitioning}
                  className={`
                    relative group h-20 rounded-xl border-2 p-3 flex flex-col items-center justify-center transition-all duration-500 overflow-hidden
                    ${isActive 
                      ? 'bg-amber-900/40 border-amber-500 text-amber-500 scale-105 shadow-[0_0_20px_rgba(245,158,11,0.2)]' 
                      : 'bg-slate-800/50 border-slate-700 hover:border-slate-500 text-slate-400 hover:text-slate-100 hover:scale-102 active:scale-95'
                    }
                  `}
                >
                  <span className="text-[11px] font-bold tracking-tight uppercase text-center leading-tight">
                    {loc.locationName}
                  </span>
                  {loc.isCrimeScene && <span className="text-[7px] text-red-500/70 mt-1">[案发地]</span>}
                  
                  {isActive && (
                    <div className="absolute top-1 right-1">
                      <div className="w-1.5 h-1.5 bg-amber-500 rounded-full animate-ping"></div>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {activeTab === 'question' && (
          <div className="space-y-3 animate-in slide-in-from-bottom-4 duration-500">
            <div className="flex flex-col sm:flex-row gap-2">
              <select 
                className="bg-slate-950 border border-slate-700 p-2.5 rounded-xl text-xs text-slate-200 focus:border-amber-500 outline-none shadow-inner"
                value={selectedSuspect}
                onChange={(e) => setSelectedSuspect(e.target.value)}
              >
                <option value="">选择审讯对象...</option>
                {suspects.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
              <div className="flex-1 flex gap-2">
                <input 
                  type="text" 
                  placeholder="询问内容 (如：案发时的动向、关于[物品]...)"
                  className="flex-1 bg-slate-950 border border-slate-700 p-2.5 rounded-xl text-xs text-slate-200 focus:border-amber-500 outline-none shadow-inner"
                  value={queryTopic}
                  onChange={(e) => setQueryTopic(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleQuestion()}
                />
                <button 
                  onClick={handleQuestion}
                  disabled={!selectedSuspect || !queryTopic}
                  className="bg-amber-600 hover:bg-amber-500 px-6 py-2 rounded-xl text-xs font-bold text-white transition-all duration-300 shadow-lg disabled:opacity-50"
                >
                  审讯
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'accuse' && (
          <div className="space-y-3 animate-in slide-in-from-bottom-4 duration-500">
            <div className="bg-red-900/5 border border-red-900/20 p-4 rounded-xl">
              <div className="flex flex-col sm:flex-row gap-3 mb-3">
                <select 
                  className="flex-1 bg-slate-950 border border-red-900/20 p-2.5 rounded-xl text-xs text-slate-200 focus:border-red-600 outline-none"
                  value={selectedSuspect}
                  onChange={(e) => setSelectedSuspect(e.target.value)}
                >
                  <option value="">锁定真凶...</option>
                  {suspects.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
                <div className="flex items-center bg-red-950/20 px-3 py-1 rounded-full border border-red-900/20">
                  <span className="text-[10px] text-red-500 font-bold uppercase tracking-tighter">
                    <i className="fas fa-shield-virus mr-2"></i>机会: {3 - state.accusationAttempts}/3
                  </span>
                </div>
              </div>
              <textarea 
                placeholder="请陈述完整的逻辑链。GM 将严谨判断你的证据链是否充足。如果逻辑断裂或证据缺失，指控将直接失败。"
                className="w-full bg-slate-950 border border-red-900/20 p-3 rounded-xl text-xs text-slate-200 h-20 focus:border-red-600 outline-none resize-none shadow-inner"
                value={accusalLogic}
                onChange={(e) => setAccusalLogic(e.target.value)}
              />
            </div>
            <button 
              disabled={!selectedSuspect || !accusalLogic || state.accusationAttempts >= 3}
              onClick={() => onAction(`[指控] 我指控 ${selectedSuspect} 为真凶。推论及证据链：${accusalLogic}`)}
              className="w-full bg-red-700 hover:bg-red-600 py-3 rounded-xl font-bold text-xs text-white uppercase tracking-widest transition-all duration-300 shadow-lg shadow-red-900/30 disabled:opacity-50 active:scale-98"
            >
              <i className="fas fa-gavel mr-2"></i> 提交最终审判
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
