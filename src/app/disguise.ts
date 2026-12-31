/** F9: 게임을 숨기고 문서 화면으로 바꾼다. */

const TITLE = '업무 정리표';

const ROWS = [
  ['번호', '항목', '담당', '기한', '상태'],
  ['1', '월간 자료 취합', '관리', '10일', '진행'],
  ['2', '비품 수량 확인', '총무', '12일', '완료'],
  ['3', '회의실 예약 정리', '총무', '15일', '진행'],
  ['4', '문서 양식 점검', '관리', '18일', '대기'],
  ['5', '보관 기한 확인', '자료', '20일', '대기'],
  ['6', '연락처 갱신', '총무', '22일', '완료'],
  ['7', '분기 일정 공유', '관리', '25일', '대기'],
];

function buildTable(): HTMLTableElement {
  const table = document.createElement('table');
  ROWS.forEach((cells, index) => {
    const row = table.insertRow();
    for (const text of cells) {
      const cell = document.createElement(index === 0 ? 'th' : 'td');
      cell.textContent = text;
      row.append(cell);
    }
  });
  return table;
}

/** F9 숨김 화면. 게임을 통째로 감추고 탭 제목도 바꾼다. */
export function createDisguise(cover: HTMLElement, game: HTMLElement) {
  const realTitle = document.title;
  const heading = document.createElement('h1');
  heading.textContent = TITLE;
  cover.append(heading, buildTable());
  return {
    toggle(): boolean {
      const hiding = cover.hidden;
      cover.hidden = !hiding;
      game.hidden = hiding;
      document.title = hiding ? TITLE : realTitle;
      return hiding;
    },
  };
}
