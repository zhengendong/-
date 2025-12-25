
import React, { useState, useEffect, useRef } from 'react';
import { TruthMatrix, GameState, EvidenceDetail } from './types';
import { generateTruthMatrix, getGameResponse } from './services/geminiService';
import { Handbook } from './components/Handbook';
import { InteractionPanel } from './components/InteractionPanel';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [loading, setLoading] = useState(false);
  const [inputVal, setInputVal] = useState('');
  const [customPrompt, setCustomPrompt] = useState('');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [sceneBlur, setSceneBlur] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);
  
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [gameState?.logs]);

  const resetGame = () => {
    setGameState(null);
    setLoading(false);
    setInitError(null);
    setInputVal('');
    setCustomPrompt('');
    setIsMobileMenuOpen(false);
    setSceneBlur(false);
  };

  const initGame = async (random: boolean) => {
    setLoading(true);
    setInitError(null);
    try {
      const matrix = await generateTruthMatrix(random ? undefined : customPrompt);
      if (!matrix || !matrix.map || matrix.map.length < 5) {
        throw new Error("生成的案件矩阵不完整或地点不足。");
      }

      // 找到尸体发现地点
      const crimeScene = matrix.map.find(m => m.isCrimeScene) || matrix.map[0];
      const startLocation = crimeScene.locationName;
      
      const victimEvidence: EvidenceDetail = {
        name: matrix.victim.name,
        description: matrix.victim.status,
        locationFound: startLocation,
        isVictim: true
      };

      const initialState: GameState = {
        currentLocation: startLocation,
        inventory: [matrix.victim.name],
        evidenceDetails: [victimEvidence],
        interrogatedAlibis: {},
        logs: [{ role: 'system', content: `【案件启动】真相矩阵已锁定。死者：${matrix.victim.name}。` }],
        isGameOver: false,
        gameResult: null,
        accusationAttempts: 0,
        matrix: matrix
      };
      
      const firstResponse = await getGameResponse(initialState, `开始游戏。我现在在案发地点 ${startLocation}。这里发现了${matrix.victim.name}的尸体。请作为 GM 开启这段悬疑旅程，描述当前环境及可交互物品。`);
      initialState.logs.push({ role: 'gm', content: firstResponse });
      
      setGameState(initialState);
    } catch (e: any) {
      console.error(e);
      setInitError(e.message || "无法连接到真相矩阵，请重试。");
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (actionText: string) => {
    if (!gameState || loading || gameState.isGameOver) return;
    
    // Debug Command
    if (actionText === "SHOW MATRIX") {
      setGameState(prev => prev ? ({
        ...prev,
        logs: [...prev.logs, 
          { role: 'user', content: actionText },
          { role: 'system', content: `【真相矩阵调试】\n凶手：${prev.matrix?.killer}\n动机：${prev.matrix?.motive}\n手法：${prev.matrix?.method}\n地点数：${prev.matrix?.map.length}\n嫌疑人数：${prev.matrix?.suspects.length}` }
        ]
      }) : null);
      return;
    }

    setLoading(true);
    if (actionText.startsWith("[移动]")) setSceneBlur(true);

    const newLogs = [...gameState.logs, { role: 'user' as const, content: actionText }];
    setGameState(prev => prev ? ({ ...prev, logs: newLogs }) : null);

    try {
      const response = await getGameResponse(gameState, actionText);
      
      let updatedInventory = [...gameState.inventory];
      let updatedDetails = [...gameState.evidenceDetails];
      let updatedAlibis = { ...gameState.interrogatedAlibis };
      let updatedAttempts = gameState.accusationAttempts;
      let updatedLocation = gameState.currentLocation;

      // 调查逻辑：只有调查动作能更新证物目录
      if (actionText.includes("调查") || actionText.includes("Investigate")) {
        gameState.matrix?.map.forEach(loc => {
          loc.items.forEach(item => {
            if (actionText.includes(`[${item.name}]`) && !updatedInventory.includes(item.name)) {
              updatedInventory.push(item.name);
              updatedDetails.push({
                name: item.name,
                description: item.description,
                locationFound: loc.locationName
              });
            }
          });
        });
      }

      // 审讯逻辑
      if (actionText.includes("审讯") || actionText.includes("Interrogating")) {
        gameState.matrix?.suspects.forEach(s => {
          if (actionText.includes(s.name) && !updatedAlibis[s.name]) {
            updatedAlibis[s.name] = s.alibi;
          }
        });
      }

      // 移动逻辑
      if (actionText.startsWith("[移动]")) {
        const parts = actionText.split("前往 ");
        if (parts[1]) updatedLocation = parts[1].trim();
      }

      // 指控逻辑
      let result: 'win' | 'lose' | null = null;
      let isOver = false;

      if (actionText.includes("[指控]")) {
        if (response.includes("指控成功")) {
          result = 'win';
          isOver = true;
        } else {
          updatedAttempts += 1;
          if (updatedAttempts >= 3) {
            result = 'lose';
            isOver = true;
          }
        }
      }

      setGameState(prev => prev ? ({
        ...prev,
        currentLocation: updatedLocation,
        inventory: updatedInventory,
        evidenceDetails: updatedDetails,
        interrogatedAlibis: updatedAlibis,
        accusationAttempts: updatedAttempts,
        isGameOver: isOver,
        gameResult: result,
        logs: [...newLogs, { role: 'gm', content: response }]
      }) : null);

    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setTimeout(() => setSceneBlur(false), 500);
    }
  };

  const renderLogContent = (content: string) => {
    const parts = content.split(/(\[.*?\])/g);
    return parts.map((part, i) => {
      if (part.startsWith('[') && part.endsWith(']')) {
        const itemName = part.slice(1, -1);
        return (
          <button
            key={i}
            onClick={() => handleAction(`调查 [${itemName}]`)}
            className="inline-block px-1 mx-0.5 bg-amber-900/30 border-b-2 border-amber-600 text-amber-400 font-bold hover:bg-amber-600 hover:text-white transition-all rounded-t-sm"
          >
            {part}
          </button>
        );
      }
      return part;
    });
  };

  if (!gameState) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-slate-950 text-slate-100 font-serif">
        <div className="max-w-xl w-full space-y-8 text-center">
          <header className="space-y-2 animate-in fade-in slide-in-from-top-4 duration-700">
            <h1 className="text-6xl font-bold tracking-tighter text-amber-500 italic drop-shadow-lg">暗影之心</h1>
            <p className="text-slate-500 mono text-xs tracking-[0.4em] uppercase">Truth Matrix Protocol</p>
          </header>
          
          <div className="p-8 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl space-y-6">
            <p className="text-slate-400 text-sm italic leading-relaxed">
              “逻辑的链条一旦断裂，阴影便会吞噬真相。作为侦探，你的任务是重构那个唯一的、不可撼动的矩阵。”
            </p>
            <textarea 
              placeholder="（可选）输入背景碎片：如“19世纪伦敦”、“废弃修道院”..."
              className="w-full bg-slate-950 border border-slate-700 p-4 rounded-xl text-sm h-32 text-slate-200 focus:border-amber-500 outline-none transition"
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
            />
            {initError && (
              <div className="p-3 bg-red-900/20 border border-red-500/50 rounded-lg text-red-400 text-xs text-left">
                <i className="fas fa-exclamation-triangle mr-2"></i> {initError}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button 
                onClick={() => initGame(false)} 
                disabled={loading}
                className="py-4 bg-amber-700 hover:bg-amber-600 rounded-xl font-bold transition-all shadow-lg active:scale-95 disabled:opacity-50"
              >
                开启推演
              </button>
              <button 
                onClick={() => initGame(true)} 
                disabled={loading}
                className="py-4 bg-slate-800 hover:bg-slate-700 rounded-xl font-bold transition-all shadow-lg active:scale-95 disabled:opacity-50"
              >
                命运随机
              </button>
            </div>
          </div>
          {loading && (
            <div className="space-y-3">
              <div className="flex justify-center gap-1">
                {[1,2,3].map(i => <div key={i} className="w-1 h-1 bg-amber-500 rounded-full animate-bounce" style={{animationDelay: `${i*100}ms`}}></div>)}
              </div>
              <p className="text-amber-500/80 mono text-[10px] animate-pulse uppercase tracking-[0.2em]">正在构建真相矩阵...</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col md:flex-row bg-slate-950 text-slate-200 overflow-hidden font-serif">
      {isMobileMenuOpen && (
        <div className="fixed inset-0 bg-black/60 z-30 md:hidden backdrop-blur-sm" onClick={() => setIsMobileMenuOpen(false)} />
      )}

      <div className={`
        fixed inset-y-0 left-0 z-40 md:relative md:inset-auto md:flex md:w-80 transition-transform duration-300
        ${isMobileMenuOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full md:translate-x-0'}
      `}>
        <Handbook state={gameState} onClose={() => setIsMobileMenuOpen(false)} />
      </div>

      <div className={`flex-1 flex flex-col h-full border-x border-slate-800 relative transition-all duration-700 ${sceneBlur ? 'blur-md grayscale opacity-50' : 'blur-0 grayscale-0 opacity-100'} bg-[url('https://www.transparenttextures.com/patterns/dark-matter.png')]`}>
        <div className="md:hidden flex items-center justify-between p-4 bg-slate-900 border-b border-slate-800">
          <button onClick={() => setIsMobileMenuOpen(true)} className="text-amber-500 text-lg">
            <i className="fas fa-book"></i>
          </button>
          <span className="text-amber-600 font-bold italic">暗影之心</span>
          <div className="text-red-500 text-xs">机会: {3 - gameState.accusationAttempts}</div>
        </div>

        <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 md:p-10 space-y-10 scroll-smooth">
          {gameState.logs.map((log, i) => (
            <div key={i} className={`flex ${log.role === 'user' ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2 duration-500`}>
              <div className={`max-w-[90%] md:max-w-[75%] p-5 rounded-2xl border shadow-xl ${
                log.role === 'user' 
                ? 'bg-slate-800 border-amber-900/30 text-slate-100 italic' 
                : log.role === 'system'
                ? 'bg-slate-950/50 border-blue-900/20 text-blue-400 mono text-[10px] py-2 px-4 italic'
                : 'bg-slate-900/80 border-slate-800 text-slate-200 leading-relaxed backdrop-blur-sm'
              }`}>
                <div className="whitespace-pre-wrap">
                   {renderLogContent(log.content)}
                </div>
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="bg-slate-900/40 p-4 rounded-xl border border-slate-800 flex gap-2 items-center">
                <div className="w-1.5 h-1.5 bg-amber-600 rounded-full animate-pulse"></div>
                <span className="text-[10px] text-slate-500 mono uppercase tracking-widest">真相推演中...</span>
              </div>
            </div>
          )}
        </div>

        <InteractionPanel state={gameState} onAction={handleAction} />
        
        <div className="p-4 bg-slate-950/80 border-t border-slate-800 flex gap-3 backdrop-blur-md">
          <input 
            type="text" 
            className="flex-1 bg-slate-900 border border-slate-800 p-3 rounded-xl text-sm focus:border-amber-600 outline-none transition text-slate-200 placeholder-slate-600"
            placeholder="下达调查指令 (例如: 调查 [壁炉] 或询问 NPC)..."
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && inputVal && (handleAction(inputVal), setInputVal(''))}
          />
          <button 
            onClick={() => { if(inputVal) { handleAction(inputVal); setInputVal(''); } }}
            className="bg-amber-600 hover:bg-amber-500 px-8 py-2 rounded-xl font-bold text-sm text-white shadow-lg transition-transform active:scale-95"
          >
            发送
          </button>
        </div>
      </div>

      {gameState.isGameOver && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 backdrop-blur-2xl p-6 animate-in fade-in duration-1000">
          <div className="bg-slate-900 border-2 border-amber-600/40 max-w-2xl w-full p-10 rounded-3xl text-center space-y-8 shadow-[0_0_80px_rgba(217,119,6,0.15)] relative overflow-hidden">
            <div className="absolute top-0 left-0 text-[120px] text-slate-800/20 font-bold -translate-x-1/4 -translate-y-1/4 select-none pointer-events-none italic">
              TRUTH
            </div>
            
            <h2 className={`text-5xl font-bold tracking-tighter ${gameState.gameResult === 'win' ? 'text-amber-500' : 'text-red-600'}`}>
              {gameState.gameResult === 'win' ? '🎊 指控成功！真相大白' : '💀 调查终结'}
            </h2>
            
            <div className="bg-slate-950/60 p-8 rounded-2xl text-left border border-slate-800 space-y-6 relative z-10 shadow-inner">
              <div className="flex items-center gap-4 border-b border-slate-800 pb-4">
                <div className="w-12 h-12 bg-amber-900/20 rounded-full flex items-center justify-center text-amber-500 text-2xl">
                   <i className="fas fa-fingerprint"></i>
                </div>
                <div>
                  <p className="text-xs text-slate-500 uppercase tracking-widest mb-1">幕后真凶</p>
                  <p className="text-2xl font-bold text-slate-100 tracking-tight">{gameState.matrix?.killer}</p>
                </div>
              </div>
              
              <div className="space-y-4">
                <p><span className="text-amber-500 font-bold text-xs uppercase block mb-1">杀人动机</span>
                   <span className="text-slate-300 italic">“{gameState.matrix?.motive}”</span></p>
                <p><span className="text-amber-500 font-bold text-xs uppercase block mb-1">案件真相</span>
                   <span className="text-slate-300 leading-relaxed block">{gameState.matrix?.method}</span></p>
              </div>
            </div>

            <button 
              onClick={resetGame}
              className="group relative px-16 py-5 bg-amber-600 hover:bg-amber-500 rounded-2xl font-bold text-xl transition-all hover:scale-105 active:scale-95 shadow-xl shadow-amber-900/20"
            >
              <span className="relative z-10 flex items-center gap-3">
                <i className="fas fa-redo-alt group-hover:rotate-180 transition-transform duration-500"></i> 返回主界面
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
