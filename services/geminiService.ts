
import { GoogleGenAI, Type } from "@google/genai";
import { TruthMatrix, GameState } from "../types";

function cleanJsonString(jsonStr: string): string {
  return jsonStr
    .replace(/```json/g, "")
    .replace(/```/g, "")
    .trim();
}

export async function generateTruthMatrix(customPrompt?: string): Promise<TruthMatrix> {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const model = "gemini-3-flash-preview";
  
  const prompt = `你是一个顶级侦探游戏设计师。请生成一个逻辑严密的中文谋杀案“真相矩阵”。
    
    核心规则：
    1. 生成 5-8 名嫌疑人 (suspects)。
    2. 生成至少 5 处物理地点 (map)。其中一处必须标记为 isCrimeScene: true (即发现尸体的地方)。
    3. 每个地点包含若干可交互物品 (items)。
       - 物品属性：name, description, isRealEvidence (是否为能推导出真相的证物)。
       - 干扰项：至少一半的物品应该是日常物品或无意义的干扰项 (isRealEvidence: false)。
    4. 嫌疑人逻辑：
       - 每个人有真实 timeline 和口供 alibi。
       - 只有凶手在 alibi 中撒谎，谎言必须与 timeline 或某件 isRealEvidence 证物存在逻辑死结。
    
    ${customPrompt ? `案情背景设定：${customPrompt}` : "随机生成一个具有现代悬疑感或经典阿加莎风格的背景。"}
    
    请严格返回 JSON 格式。`;

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          victim: { 
            type: Type.OBJECT,
            properties: { name: { type: Type.STRING }, status: { type: Type.STRING } },
            required: ["name", "status"]
          },
          killer: { type: Type.STRING },
          motive: { type: Type.STRING },
          method: { type: Type.STRING },
          suspects: {
            type: Type.ARRAY,
            minItems: 5,
            maxItems: 8,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                timeline: { type: Type.STRING },
                alibi: { type: Type.STRING }
              },
              required: ["name", "timeline", "alibi"]
            }
          },
          map: {
            type: Type.ARRAY,
            minItems: 5,
            items: {
              type: Type.OBJECT,
              properties: {
                locationName: { type: Type.STRING },
                description: { type: Type.STRING },
                isCrimeScene: { type: Type.BOOLEAN },
                items: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: { 
                      name: { type: Type.STRING }, 
                      description: { type: Type.STRING },
                      isRealEvidence: { type: Type.BOOLEAN }
                    },
                    required: ["name", "description", "isRealEvidence"]
                  }
                }
              },
              required: ["locationName", "description", "isCrimeScene", "items"]
            }
          }
        },
        required: ["victim", "killer", "motive", "method", "suspects", "map"]
      }
    }
  });

  const rawText = response.text || "{}";
  const cleanedText = cleanJsonString(rawText);
  
  try {
    return JSON.parse(cleanedText);
  } catch (e) {
    console.error("JSON 解析失败:", rawText);
    throw new Error("真相矩阵生成失败，请重试。");
  }
}

export async function getGameResponse(state: GameState, userInput: string): Promise<string> {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const model = "gemini-3-flash-preview";
  
  const systemInstruction = `
    你是一名严谨、冷酷的侦探游戏主理人（GM）。
    
    真相矩阵：
    ${JSON.stringify(state.matrix)}
    
    GM 指南（必须严格遵守）：
    1. 移动与环境描写：
       - 当玩家移动到新地点时，以沉浸式、有氛围感的散文形式描述当前环境。
       - **沉浸式交互**：严禁直接以列表形式陈列可交互物品。必须将可交互物品自然地融入文字描写中（例如：“在昏暗的[书架]旁，散落着几张发黄的纸片...”）。
       - 所有的可交互物品必须且只能使用 [物品名] 形式在文字中标出。
    2. 调查：
       - 当玩家输入“调查 [物品]”时，给出关于该物品的详细视觉和触觉描述。
       - 如果该物品在矩阵中标记为 isRealEvidence: true，描述中应包含暗示真相的关键细节。
    3. 审讯：简化表达为“审讯 [姓名]：”。仅在此时透露其口供 (alibi)。
    4. 指控：
       - 严谨判断玩家提供的证据链是否足以锁定凶手、动机和手法。
       - 若证据不足或逻辑错误，回复“指控失败”或“证据链不足”。
       - **反试错保护**：绝对禁止在失败时提供任何理由或提示。
    5. 风格：沉浸式、黑色电影风格、严肃、文学性中文字句。
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: userInput,
      config: { systemInstruction }
    });
    return response.text || "在这黑暗中，没有一丝回音。";
  } catch (e: any) {
    return `[系统异常] 逻辑矩阵发生扰动: ${e.message}`;
  }
}
