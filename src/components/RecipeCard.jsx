import React from 'react';

//단일 레시피의 상세 정보를 표시하는 UI 컴포넌트
function RecipeCard({ recipe, index, isFoodSafety, aiVersion }) {
  return (
    <div className="recipe-card" style={{ marginBottom: '30px' }}>
      
      <div style={{ marginBottom: '10px' }}>
        <span style={{ 
          backgroundColor: isFoodSafety ? '#fef3c7' : '#e0f2fe', 
          color: isFoodSafety ? '#d97706' : '#0369a1',
          padding: '4px 10px', 
          borderRadius: '6px', 
          fontSize: '13px', 
          fontWeight: 'bold' 
        }}>
          {/* ✨ 뱃지 출력 로직 고도화: 추천 메뉴 검색 시 식약처 오류로 AI가 대체 생성한 경우를 명확히 안내합니다. */}
          {isFoodSafety 
            ? '📌 식약처 원본 레시피' 
            : recipe.isRecommendedFetch && recipe.isAIGenerated
              ? `✨ 버전 ${aiVersion} (AI 대체 생성)`
              : `✨ 버전 ${aiVersion} ${recipe.isAIGenerated && index === 0 ? '(AI 자체 생성)' : '(요청 반영됨)'}`}
        </span>
      </div>

      <h2 className="recipe-title">{recipe.title}</h2>
      
      <span className="calories-badge">
        🔥 예상 열량: {recipe.calories} kcal
      </span>
      
      <hr className="divider" />

      <h3 className="section-title">🛒 준비할 재료</h3>
      <ul className="ingredients-list">
        {recipe.ingredients.map((ing, idx) => (
          <li key={idx}>{ing}</li>
        ))}
      </ul>

      <h3 className="section-title">👨‍🍳 조리 순서</h3>
      <ol className="steps-list">
        {recipe.steps.map((step, idx) => (
          <li key={idx}>{step}</li>
        ))}
      </ol>

      {index === 0 && isFoodSafety && recipe.relatedRecipes && recipe.relatedRecipes.length > 0 && (
        <div style={{ marginBottom: '25px', padding: '16px', backgroundColor: '#f8fafc', borderRadius: '10px', border: '1px dashed #cbd5e1' }}>
          <h4 style={{ margin: '0 0 10px 0', fontSize: '15px', color: '#475569' }}>
            🔍 식약처 추천 유사 레시피
          </h4>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {recipe.relatedRecipes.map((name, idx) => (
              <span key={idx} style={{ backgroundColor: '#e2e8f0', color: '#334155', padding: '5px 12px', borderRadius: '20px', fontSize: '13px', fontWeight: '500' }}>
                # {name}
              </span>
            ))}
          </div>
        </div>
      )}

      {recipe.tip && (
        <div className="tip-box">
          <span className="tip-title">💡 오토쿡 셰프의 꿀팁</span>
          <span className="tip-content">{recipe.tip}</span>
        </div>
      )}
    </div>
  );
}

export default RecipeCard;