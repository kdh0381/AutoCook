import { useState } from 'react';
import axios from 'axios';
import SearchForm from './components/SearchForm';
import RecipeCard from './components/RecipeCard';
import ModifyForm from './components/ModifyForm';
import './App.css';

// API 기본 URL을 상수로 분리
const API_BASE_URL = 'http://localhost:5000/api/recipe';

function App() {
  // 1. 상태(State) 관리 영역
  const [menuName, setMenuName] = useState('');           // 사용자 검색어
  const [recipeList, setRecipeList] = useState([]);       // 렌더링될 레시피 배열
  const [loading, setLoading] = useState(false);          // 초기 검색 로딩 상태
  const [error, setError] = useState('');                 // 에러 메시지 상태
  const [modifyRequest, setModifyRequest] = useState(''); // 레시피 수정 요청 텍스트
  const [modifying, setModifying] = useState(false);      // 레시피 수정 로딩 상태

  // 2. 비동기 API 통신 및 비즈니스 로직

  //최초 레시피 검색 핸들러
  const handleSearch = async (e) => {
    e.preventDefault();
    if (!menuName.trim()) return;

    setLoading(true);
    setError('');
    setRecipeList([]); 
    setModifyRequest(''); 

    try {
      const response = await axios.get(`${API_BASE_URL}?menuName=${encodeURIComponent(menuName)}`);
      setRecipeList([response.data]);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.error || '레시피를 가져오는 데 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  
  //레시피 수정 및 추천 메뉴
  const handleModify = async (e) => {
    e.preventDefault();
    const requestText = modifyRequest.trim();
    if (!requestText || recipeList.length === 0) return;

    const latestRecipe = recipeList[recipeList.length - 1]; // 수정 시 기준이 될 가장 최근 레시피
    const firstRecipe = recipeList[0];                      // 추천 메뉴 목록을 참조할 최초 레시피

    // 사용자의 불규칙한 띄어쓰기를 무시하기 위해 모든 공백 제거
    const noSpaceRequest = requestText.replace(/\s+/g, '');

    // 긴 이름의 메뉴가 짧은 메뉴명에 선점당하지 않도록 글자 수 기준 내림차순 정렬
    const sortedRelated = [...(firstRecipe.relatedRecipes || [])].sort((a, b) => b.length - a.length);

    // 정규화된 사용자의 입력 텍스트 안에 추천 메뉴명이 포함되어 있는지 탐색
    const matchedMenu = sortedRelated.find(name => {
      const noSpaceName = name.replace(/\s+/g, '');
      return noSpaceRequest.includes(noSpaceName);
    });

    setModifying(true);
    setError('');

    try {
      if (matchedMenu) {
        // 규칙 1: 추천 메뉴 입력 시 -> AI 호출 비용 절감을 위해 식약처 원본 데이터 API 재검색
        const response = await axios.get(`${API_BASE_URL}?menuName=${encodeURIComponent(matchedMenu)}`);
        const newRecipe = { ...response.data, isRecommendedFetch: true };
        setRecipeList((prev) => [...prev, newRecipe]);
      } else {
        // 규칙 2: 일반 요구사항 입력 시 -> Gemini에게 수정 요청 전송
        const response = await axios.post(`${API_BASE_URL}/modify`, {
          originalRecipe: latestRecipe,
          userRequest: requestText
        });
        setRecipeList((prev) => [...prev, response.data]);
      }
      setModifyRequest(''); 
    } catch (err) {
      console.error(err);
      setError('레시피를 처리하는 데 실패했습니다.');
    } finally {
      setModifying(false);
    }
  };

  // 3. UI 렌더링 영역

  // AI 개입 버저닝을 위한 지역 변수 카운터
  let currentAiVersion = 0;

  return (
    <div className="container">
      <div className="header">
        <h1 className="title">
          <span className="highlight">Auto</span>Cook
        </h1>
        <p className="subtitle">AI를 활용한 스마트 공공 레시피 서비스</p>
      </div>
      
      {/* 1. 상단 검색 폼 */}
      <SearchForm 
        menuName={menuName} 
        setMenuName={setMenuName} 
        handleSearch={handleSearch} 
        loading={loading} 
        modifying={modifying} 
      />

      {/* 로딩 및 에러 처리 UI */}
      {loading && (
        <div className="status-message">
          <div className="status-icon">🍳</div>
          <div>AI 셰프가 레시피를 준비하고 있어요...</div>
        </div>
      )}
      {error && <div className="error-message">{error}</div>}

      {/* 2. 레시피 결과 카드 리스트 */}
      {recipeList.map((recipe, index) => {
        // 데이터 출처의 정확한 판별 (식약처 원본 여부)
        const isFoodSafety = !recipe.isAIGenerated && (index === 0 || recipe.isRecommendedFetch);

        // 식약처 원본이 아닐 경우(AI 개입) 버전을 1씩 증가
        if (!isFoodSafety) {
          currentAiVersion++; 
        }

        return (
          <RecipeCard 
            key={index} 
            recipe={recipe} 
            index={index} 
            isFoodSafety={isFoodSafety} 
            aiVersion={currentAiVersion} 
          />
        );
      })}

      {/* 3. 하단 수정 요청 폼 : 결과물이 1개 이상 존재할 때만 렌더링 */}
      {recipeList.length > 0 && (
        <ModifyForm 
          modifyRequest={modifyRequest} 
          setModifyRequest={setModifyRequest} 
          handleModify={handleModify} 
          modifying={modifying} 
        />
      )}
    </div>
  );
}

export default App;