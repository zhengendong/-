
export interface EvidenceDetail {
  name: string;
  description: string;
  locationFound: string;
  isVictim?: boolean;
}

export interface Suspect {
  name: string;
  timeline: string; // 真实的行动轨迹
  alibi: string;    // 交代的口供
}

export interface TruthMatrix {
  victim: {
    name: string;
    status: string; // 尸体状态描述
  };
  killer: string;
  motive: string;
  method: string;
  suspects: Suspect[]; // 5-8 名嫌疑人
  map: Array<{
    locationName: string;
    description: string;
    isCrimeScene: boolean; // 是否是案发地点
    items: Array<{ 
      name: string; 
      description: string; 
      isRealEvidence: boolean; // 是否是有效证物，还是干扰项
    }>;
  }>;
}

export interface GameState {
  currentLocation: string;
  inventory: string[]; // 已调查过的物品名称
  evidenceDetails: EvidenceDetail[]; 
  interrogatedAlibis: Record<string, string>; 
  logs: Array<{ role: 'user' | 'gm' | 'system', content: string }>;
  isGameOver: boolean;
  gameResult: 'win' | 'lose' | null;
  accusationAttempts: number;
  matrix: TruthMatrix | null;
}
