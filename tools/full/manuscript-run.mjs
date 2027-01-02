/** 원고지: 오선지를 이긴 저장에 열리고, 새로고침 · 이어하기 뒤에도 원고지이며, 빨간 펜의 뚜껑을 닫고 이긴다. */
import { finish, summon } from './staff-run.mjs';

const REDPEN = "run.enemies.find((enemy) => enemy.type === 'redpen')";
/** 다 찍었을 때의 도장 수 */
const STAMPS = 18;

export async function manuscriptRun(driver) {
  const { page, check, frames, shoot, shootBoth, screen, focused, circled } = driver;
  const { saved, press, run, reload, play, settle, wrap } = driver;
  await page.evaluate(() => localStorage.removeItem('margin.v1.run'));
  await reload();
  const before = await saved();
  await press('Enter');
  for (let count = 0; count < 4 && !(await focused()).startsWith('지면'); count += 1) {
    await press('w');
  }
  for (let count = 0; count < 3 && (await circled()) !== '원고지'; count += 1) await press('d');
  check('오선지를 이기면 원고지를 고를 수 있다', (await circled()) === '원고지', await circled());
  await shootBoth('19-select');
  await press('Enter');
  check('원고지에서 시작한다', (await run('run?.config.stage')) === 'manuscript', await screen());
  await play(40);
  await settle();
  await shoot('19-manuscript');
  await press('Escape');
  await reload();
  check('이어하기에 원고지가 보인다', (await focused()).includes('원고지'), await focused());
  await press('Enter');
  check('이어해도 원고지다', (await run('run?.config.stage')) === 'manuscript');
  await press('Escape');
  await settle();
  await summon(driver);
  check('빨간 펜의 둘레를 돌면 뚜껑이 닫힌다', await wrap('cap', REDPEN));
  await frames(12);
  await shoot('19-redpen');
  await finish(driver);
  check('원고지에서 이긴다', (await screen()) === 'result' && (await run('run.status')) === 'won');
  await shootBoth('19-manuscript-result');
  const after = await saved();
  check(
    '오선지의 덧칠은 그대로다',
    JSON.stringify(after.stages.staff) === JSON.stringify(before.stages.staff),
  );
  const { tiers } = after.stages.manuscript;
  check('원고지에서 이긴 단계가 남는다', Object.values(tiers).join() === '0');
  const stamped = ['cap', 'proofed'].every((id) => after.stamps.includes(id));
  check('마개와 탈고 도장을 찍는다', stamped);
  await reload();
  await page.locator('#stage .screen button', { hasText: '도장첩' }).click();
  await frames(2);
  const cards = await page.locator('.stamp-card').count();
  check(`도장첩에 ${STAMPS}개가 있다`, cards === STAMPS, String(cards));
  await shootBoth('19-stamps');
  await press('Escape');
}

/** 휴대폰에서 원고지 한 판. 오선지를 이긴 결과 화면에서 이어진다. */
export async function manuscriptOnPhone({ driver, tap, button, look, check }) {
  const { page, run, screen, play, settle, frames } = driver;
  await tap(button('캐릭터 선택'));
  await tap(page.locator('.line.stage').getByText('원고지', { exact: true }));
  check('원고지를 손가락으로 고른다', (await driver.saved()).stage === 'manuscript');
  await look('캐릭터-원고지');
  await tap(page.locator('[data-character="clerk"]'));
  await tap(page.locator('.character-panel .primary'));
  check('원고지에서 시작한다', (await run('run?.config.stage')) === 'manuscript', await screen());
  await play(75);
  await settle();
  await look('원고지');
  await summon(driver);
  await play((await run('run.time')) + 11);
  await look('빨간펜');
  await finish(driver);
  check('원고지에서 이긴다', (await screen()) === 'result' && (await run('run.status')) === 'won');
  await frames(25);
  await look('결과-원고지');
  await tap(button('제목으로'));
  await look('제목-세지면');
}
