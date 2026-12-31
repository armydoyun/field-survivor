/** 진짜 터치 이벤트를 보내는 손가락. */

/**
 * 여러 손가락을 대고 끌고 뗀다. points는 닿아 있는 것 전부, 뗄 때는 떼는 것(없으면 모두)이다.
 * 브라우저는 끈 것을 다음 갱신에 모아 보내므로, 페이지에 닿을 때까지 기다린다. 그래야 다음 것과 합쳐지지 않는다.
 */
export async function createFingers(page) {
  const session = await page.context().newCDPSession(page);
  await page.evaluate(() => {
    window.addEventListener('pointermove', ({ clientX, clientY }) => {
      window.lastMove = [clientX, clientY];
    });
  });
  return async (type, ...points) => {
    await session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: points.map(([x, y, id], index) => ({ x, y, id: id ?? index })),
    });
    if (type !== 'touchMove') return;
    await page.waitForFunction(
      ([x, y]) => Math.hypot(window.lastMove?.[0] - x, window.lastMove?.[1] - y) < 1,
      points[0],
      { polling: 10, timeout: 5000 },
    );
  };
}
