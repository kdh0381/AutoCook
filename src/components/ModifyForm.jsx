import React from 'react';

//기존 레시피에 대한 커스텀 요청 컴포넌트
function ModifyForm({ modifyRequest, setModifyRequest, handleModify, modifying }) {
  return (
    <div className="modify-section" style={{ backgroundColor: '#fff', padding: '20px', borderRadius: '16px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
      <h3 className="section-title" style={{ marginTop: 0, fontSize: '16px' }}>💬 레시피 추가 변경 요청</h3>
      <p style={{ fontSize: '13px', color: '#64748b', marginBottom: '15px' }}>가장 마지막 버전의 레시피를 기준으로 수정합니다.</p>
      
      <form onSubmit={handleModify} className="modify-form">
        <input
          type="text"
          className="modify-input"
          placeholder="예: 탄수화물을 줄이고 단백질 위주로 다시 짜줘"
          value={modifyRequest}
          onChange={(e) => setModifyRequest(e.target.value)}
          disabled={modifying}
        />
        <button type="submit" disabled={modifying || !modifyRequest.trim()} className="modify-button">
          {modifying ? '수정 중...' : '다시 요리하기'}
        </button>
      </form>
      
      {modifying && <div className="modifying-message">요청하신 내용을 반영하여 새로운 레시피를 만들고 있습니다...</div>}
    </div>
  );
}

export default ModifyForm;