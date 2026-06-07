import express from 'express';
import axios from 'axios';
import { generateRecipeWithAI } from '../utils/gemini.js';

const router = express.Router();

//요리 이름을 기반으로 식약처 API를 검색하고, 결과가 없을 시 AI가 레시피 제작
router.get('/', async (req, res) => {
  const { menuName } = req.query;

  if (!menuName) {
    return res.status(400).json({ error: '요리 이름을 입력해 주세요.' });
  }

  try {
    const keyId = process.env.FOOD_SAFETY_API_KEY;
    const serviceId = 'COOKRCP01';
    const dataType = 'json';
    const startIdx = 1;
    const endIdx = 10; 
    const searchParam = `RCP_NM=${encodeURIComponent(menuName)}`;

    const foodSafetyUrl = `http://openapi.foodsafetykorea.go.kr/api/${keyId}/${serviceId}/${dataType}/${startIdx}/${endIdx}/${searchParam}`;
    const foodResponse = await axios.get(foodSafetyUrl);
    
    // 식약처 API 서버 자체의 에러 핸들링
    if (foodResponse.data.RESULT) {
      console.error("API 인증/요청 에러:", foodResponse.data.RESULT.MSG);
      return res.status(500).json({ error: `식약처 API 오류: ${foodResponse.data.RESULT.MSG}` });
    }

    const resultCode = foodResponse.data.COOKRCP01?.RESULT?.CODE;
    
    // 공공데이터에 요리가 없는 경우 AI 단독 생성 모드로 전환
    if (resultCode === 'INFO-200' || !foodResponse.data.COOKRCP01?.row) {
      console.log(`'${menuName}' 식약처 데이터 없음. AI 단독 레시피 생성 시작.`);
      
      const fallbackPrompt = `
        너는 전문 요리사이자 영양사야. 
        사용자가 '${menuName}'의 레시피를 요청했지만, 공공데이터에 해당 레시피가 없어.
        네가 가진 요리 지식을 바탕으로 이 요리에 대한 맛있고 정확한 표준 레시피를 직접 작성해 줘.
        
        반드시 아래 정의된 JSON 구조로만 답변을 반환해야 해. 다른 부연 설명이나 마크다운 텍스트는 절대 포함하지 마.
        {
          "title": "${menuName}",
          "calories": "열량 숫자만 (예: 450)",
          "ingredients": ["재료1", "재료2", "재료3"],
          "steps": ["1단계 조리법", "2단계 조리법"],
          "tip": "맛을 내기 위한 핵심 조리 꿀팁"
        }
      `;

      try {
        const aiRecipe = await generateRecipeWithAI(fallbackPrompt);
        aiRecipe.isAIGenerated = true; // 프론트엔드 출처 판별 플래그
        return res.json(aiRecipe);
      } catch (aiError) {
        console.error("AI 단독 생성 중 에러:", aiError);
        return res.status(500).json({ error: 'AI가 레시피를 생성하는 중 문제가 발생했습니다.' });
      }
    }

    const recipes = foodResponse.data.COOKRCP01.row;
    const recipeData = recipes[0]; 

    // 유사 레시피 추출
    const relatedRecipes = recipes
      .map(r => r.RCP_NM)
      .filter(name => name !== recipeData.RCP_NM);

    // 식약처 원본 데이터를 AI를 통해 JSON 형태로 정제
    const prompt = `
      너는 전문 요리사이자 영양사야. 제공되는 공공데이터 레시피 정보를 분석해서, 
      사용자가 읽기 편하고 친절한 말투로 정제해 줘.
      단, 요리 이름(title)은 절대로 임의로 수식어를 붙이거나 변경하지 말고 제공된 요리명 그대로 작성해.
      
      반드시 아래 정의된 JSON 구조로만 답변을 반환해야 해. 다른 부연 설명이나 마크다운 텍스트는 절대 포함하지 마.

      {
        "title": "${recipeData.RCP_NM}", 
        "calories": "열량 숫자만 (예: 450)",
        "ingredients": ["재료1", "재료2", ...],
        "steps": [
          "1단계 조리법 (이모지는 사용하지 말고, 순번(예: 1., 2. )도 사용하지 말아줘)",
          "2단계 조리법"
        ],
        "tip": "자취생을 위한 대체 식재료나 조리 꿀팁"
      }

      [원본 데이터]
      요리명: ${recipeData.RCP_NM}
      재료정보: ${recipeData.RCP_PARTS_DTLS}
      조리방법: ${recipeData.MANUAL01} ${recipeData.MANUAL02} ${recipeData.MANUAL03} ${recipeData.MANUAL04} ${recipeData.MANUAL05}
    `;

    const cleanRecipe = await generateRecipeWithAI(prompt);
    
    cleanRecipe.relatedRecipes = relatedRecipes;
    cleanRecipe.isAIGenerated = false; 

    res.json(cleanRecipe);

  } catch (error) {
    console.error("서버 내부 에러:", error);
    res.status(500).json({ error: '서버 에러가 발생했습니다.' });
  }
});


//기존 레시피와 사용자의 요구사항을 결합하여 새로운 레시피를 생성
router.post('/modify', async (req, res) => {
  const { originalRecipe, userRequest } = req.body;

  if (!originalRecipe || !userRequest) {
    return res.status(400).json({ error: '기존 레시피와 수정 요청 사항이 필요합니다.' });
  }

  try {
    const prompt = `
      너는 전문 요리사이자 영양사야. 아래 [기존 레시피]를 바탕으로 사용자의 [수정 요청 사항]을 완벽하게 반영해서 레시피를 다시 작성해 줘.

      [수정 요청 사항]: "${userRequest}"
      
      [기존 레시피]:
      ${JSON.stringify(originalRecipe)}

      반드시 기존과 동일한 아래 JSON 구조로만 답변을 반환해. 다른 부연 설명이나 마크다운 텍스트는 절대 포함하지 마.
      {
        "title": "요리 이름 (수정된 내용 반영)",
        "calories": "열량 숫자만",
        "ingredients": ["재료1", "재료2"],
        "steps": ["1단계 조리법", "2단계 조리법"],
        "tip": "수정된 레시피에 맞는 꿀팁"
      }
    `;

    const modifiedRecipe = await generateRecipeWithAI(prompt);
    
    // 원본 데이터의 메타 정보(추천 목록, 출처 플래그)를 상속
    if (originalRecipe.relatedRecipes) {
      modifiedRecipe.relatedRecipes = originalRecipe.relatedRecipes;
    }
    modifiedRecipe.isAIGenerated = originalRecipe.isAIGenerated;

    res.json(modifiedRecipe);

  } catch (error) {
    console.error("레시피 수정 중 에러:", error);
    res.status(500).json({ error: '레시피를 수정하는 중 에러가 발생했습니다.' });
  }
});

export default router;