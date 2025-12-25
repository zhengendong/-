
import React, { useState } from 'react';
import { GameState, EvidenceDetail } from '../types';

interface HandbookProps {
  state: GameState;
  onClose?: () => void;
}

export const Handbook: React.FC<HandbookProps> = ({ state, onClose }) => {
  const [selectedEvidence, setSelectedEvidence] = useState<EvidenceDetail | null>(null);

  const groupedEvidence = state.evidenceDetails.reduce((acc, item) => {
    if (!acc[item.locationFound]) acc[item.locationFound] = [];
    acc[item.locationFound].push(item);
    return acc;
  }, {} as Record<string, EvidenceDetail[]>);

  return (
    <div className="bg-slate-900 w-full md:w-80 h-full border-r border-slate-700 flex flex-col p-6 overflow-y-auto relative shadow-2xl">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold text-amber-500 tracking-tighter uppercase">
          <i className="fas fa-archive mr-2"></i>侦探手册
        </h2>
        <button className="md:hidden text-slate-400" onClick={onClose}>
          <i className="fas fa-times"></i>
        </button>
      </div>

      <section className="mb-6">
        <div className="flex justify-between items-center mb-2">
          <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">指控机会</h3>
          <span className="text-red-500 font-mono tracking-tighter">
            {"❤️".repeat(Math.max(0, 3 - state.accusationAttempts))}
            {"🖤".repeat(Math.min(3, state.accusationAttempts))}
          </span>
        </div>
      </section>

      <section className="mb-8">
        <h3 className="text-[10px] font-bold text-slate-500 uppercase mb-4 tracking-widest">证物目录</h3>
        {Object.keys(groupedEvidence).length === 0 && (
          <p className="text-[10px] text-slate-600 italic">尚未调查到任何物品...</p>
        )}
        {Object.keys(groupedEvidence).map((loc) => {
          const items = groupedEvidence[loc];
          const isCrimeScene = state.matrix?.map.find(m => m.locationName === loc)?.isCrimeScene;
          
          return (
            <div key={loc} className="mb-4">
              <h4 className="text-[10px] text-amber-600/70 font-bold mb-2 uppercase italic border-b border-amber-900/20 flex justify-between">
                <span>📍 {loc}</span>
                {isCrimeScene && <span className="text-red-500 text-[8px]">[案发地点]</span>}
              </h4>
              <div className="space-y-2 mt-2">
                {items.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between px-3 py-2 bg-slate-800 rounded border border-slate-700/50 hover:border-amber-500/30 transition group">
                    <span className="text-xs text-slate-200 truncate pr-2">
                      {item.name} {item.isVictim && <span className="text-amber-600 text-[9px] font-mono">(死者)</span>}
                    </span>
                    <button 
                      onClick={() => setSelectedEvidence(item)}
                      className="text-amber-600 hover:text-amber-400 p-1 transition-transform group-hover:scale-110"
                      title="查看详情"
                    >
                      <i className="fas fa-plus-circle text-xs"></i>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </section>

      <section className="mb-8">
        <h3 className="text-[10px] font-bold text-slate-500 uppercase mb-4 tracking-widest">嫌疑人名录 & 供词</h3>
        <div className="space-y-3">
          {state.matrix?.suspects && state.matrix.suspects.map((suspect) => (
            <div key={suspect.name} className="p-3 bg-slate-800/40 rounded border border-slate-700/40">
              <div className="flex justify-between items-center mb-1">
                <span className="text-xs font-bold text-amber-400">{suspect.name}</span>
                <i className="fas fa-user-secret text-[10px] text-slate-600"></i>
              </div>
              {state.interrogatedAlibis[suspect.name] ? (
                <p className="text-[10px] text-slate-400 italic leading-relaxed animate-in fade-in duration-500">
                  「{state.interrogatedAlibis[suspect.name]}」
                </p>
              ) : (
                <p className="text-[10px] text-slate-600 italic">待深入询问...</p>
              )}
            </div>
          ))}
        </div>
      </section>

      <div className="mt-auto pt-6 border-t border-slate-800 text-center">
        <p className="text-[8px] text-slate-700 mono uppercase tracking-widest">Truth Matrix Protocol Active</p>
      </div>

      {selectedEvidence && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-amber-600 p-6 rounded-xl max-w-sm w-full shadow-2xl relative">
            <button 
              onClick={() => setSelectedEvidence(null)}
              className="absolute top-4 right-4 text-slate-500 hover:text-white"
            >
              <i className="fas fa-times"></i>
            </button>
            <h3 className="text-amber-500 font-bold mb-4 flex items-center gap-2 text-lg">
              <i className="fas fa-search"></i> {selectedEvidence.name}
            </h3>
            <div className="bg-slate-950 p-4 rounded border border-slate-800 text-sm text-slate-300 leading-relaxed italic">
              {selectedEvidence.description}
            </div>
            <p className="text-[10px] text-slate-600 mt-4 text-right">发现于：{selectedEvidence.locationFound}</p>
          </div>
        </div>
      )}
    </div>
  );
};
