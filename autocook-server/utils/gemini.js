import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });


//Gemini AI 모델 호출 유틸리티 함수
export const generateRecipeWithAI = async (prompt) => {
  const geminiResponse = await ai.models.generateContent({
    model: 'gemini-3.1-flash-lite-preview',
    contents: prompt,
    config: {
      responseMimeType: 'application/json'
    }
  });
  return JSON.parse(geminiResponse.text);
};