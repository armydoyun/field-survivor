/** 버튼 글에 붙이는 키 이름. 키보드가 없는 손가락 기기에서는 붙이지 않는다. */

export function withKey(label: string, key: string, touch: boolean): string {
  return touch ? label : `${label} (${key})`;
}
