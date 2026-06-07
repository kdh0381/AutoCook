import React from 'react';

//최초 레시피 검색을 위한 입력 폼 컴포넌트
function SearchForm({ menuName, setMenuName, handleSearch, loading, modifying }) {
  return (
    <form onSubmit={handleSearch} className="search-form">
      <input
        type="text"
        className="search-input"
        placeholder="오늘 어떤 요리를 해볼까요? (예: 제육볶음)"
        value={menuName}
        onChange={(e) => setMenuName(e.target.value)}
      />
      <button type="submit" disabled={loading || modifying} className="search-button">
        {loading ? '요리 중...' : '검색'}
      </button>
    </form>
  );
}

export default SearchForm;