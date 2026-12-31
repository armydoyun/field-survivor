/** 휴대폰 점검 가운데 손가락 이동. */

/** 조이스틱과 두 번 톡 치기. 손가락 하나를 댄 채로 끝내고 그 자리를 돌려준다. */
export async function joystick({ width, height, fingers, moved, frames, page, shots, check }) {
  const ring = page.locator('#stick canvas').first();
  const still = ({ x, y }) => Math.hypot(x, y) < 0.01;
  const tap = async (at) => {
    await fingers('touchStart', at);
    await fingers('touchEnd');
  };
  // 캐릭터의 오른쪽에 대고 왼쪽으로 민다. 누른 곳이 아니라 민 쪽으로 가야 한다.
  const start = [width * 0.75, height * 0.6];
  await fingers('touchStart', start);
  check('대기만 하면 서 있다', still(await moved(20)));
  const box = await ring.boundingBox();
  const off = box
    ? Math.hypot(box.x + box.width / 2 - start[0], box.y + box.height / 2 - start[1])
    : Infinity;
  check('댄 자리에 조이스틱이 생긴다', off < 1, `${off.toFixed(1)}px`);
  await fingers('touchMove', [start[0] - 30, start[1]]);
  check('민 쪽으로 간다', (await moved(30)).x < -60);
  await page.screenshot({ path: `${shots}/20-${width}-조이스틱.png` });
  await fingers('touchMove', [start[0] - 200, start[1]]);
  await fingers('touchMove', [start[0] - 130, start[1]]);
  const back = await moved(30);
  check('멀리 밀었다 조금 되돌리면 방향이 바뀐다', back.x > 60 && Math.abs(back.y) < 1);
  await fingers('touchEnd');
  check('떼면 멈추고 사라진다', still(await moved(10)) && !(await ring.isVisible()));

  const scale = Math.min(width / 1280, height / 720);
  await tap([width / 2 + 70, height / 2 + 40]);
  await frames(1);
  check('한 번 치면 움직이지 않는다', still(await moved(5)));
  // 앞의 것과 두 번 친 것이 되지 않게 기다린다.
  await frames(25);
  const spot = [width / 2 + 60, height / 2 + 30];
  await tap(spot);
  await tap(spot);
  const walked = await moved(90);
  const miss = Math.hypot(walked.x - 60 / scale, walked.y - 30 / scale);
  check('두 번 톡 치면 그 자리에 가서 멈춘다', miss < 6, `${miss.toFixed(1)}px`);
  await tap([width - 60, height / 2]);
  await tap([width - 60, height / 2]);
  check('걸어간다', (await moved(10)).x > 10);
  await tap(spot);
  check('한 번 대면 그만둔다', still(await moved(10)));

  // 16:9 바깥의 빈 띠(있으면)에서 시작해 아래로 민 채로 끝낸다.
  await fingers('touchStart', [12, height / 2]);
  const thumb = [12, height / 2 + 40];
  await fingers('touchMove', thumb);
  const down = await moved(30);
  check('왼쪽 끝에서도 된다', down.y > 60 && Math.abs(down.x) < 1);
  return thumb;
}
