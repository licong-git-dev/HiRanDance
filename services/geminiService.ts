import { GoogleGenAI } from "@google/genai";
import { User } from "../types";

// In a real app, do not expose API keys on client side. This is for demo purposes as per instructions.
// The prompt instructions say process.env.API_KEY is available.
const apiKey = process.env.API_KEY || ''; 

let aiClient: GoogleGenAI | null = null;

if (apiKey) {
  aiClient = new GoogleGenAI({ apiKey });
}

export const getDanceRecommendation = async (userQuery: string, userProfile: User): Promise<string> => {
  if (!aiClient) {
    return "AI 助手暂时不可用 (Missing API Key).";
  }

  const prompt = `
    你是一个专业的舞蹈顾问，为"Hi~燃舞舞"舞蹈工作室工作。
    用户资料:
    - 名字: ${userProfile.name}
    - 会员等级: ${userProfile.membershipLevel}
    - 当前课时余额: ${userProfile.balance}

    用户问题: "${userQuery}"

    请根据用户的问题推荐适合的舞蹈课程类型（如K-POP, Jazz, HipHop, 中国舞等）。
    工作室提供少儿舞、成人舞和中老年舞蹈。
    保持回答简短、热情、鼓励性强。不要超过100个字。
  `;

  try {
    const response = await aiClient.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });
    return response.text || "抱歉，我现在有点忙，请稍后再试。";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "网络连接异常，请检查网络。";
  }
};
