/** 브라우저의 시계를 손으로 돌리고, 네모를 그리며 도는 손을 심는다. 페이지 안에서 실행된다. */
/** 화면 갱신을 손으로 돌린다. advance(n)이 1/60초씩 n번 진행한다. */
export function takeClock() {
  let now = 0;
  let waiting = [];
  performance.now = () => now;
  window.requestAnimationFrame = (callback) => waiting.push(callback);
  // 빨리 넘길 때는 전장을 칠하는 것만 건너뛴다(한 번만 그리는 아이콘은 그대로). 그리는 코드는 그대로 돌아 오류가 나면 드러난다.
  let blind = false;
  for (const name of ['drawImage', 'fill', 'stroke', 'fillRect', 'fillText', 'strokeText']) {
    const paint = CanvasRenderingContext2D.prototype[name];
    CanvasRenderingContext2D.prototype[name] = function (...args) {
      if (!blind || this.canvas.id !== 'paper') paint.apply(this, args);
    };
  }
  const press = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code }));
  let held = [];
  const hold = (codes) => {
    for (const code of held) if (!codes.includes(code)) press('keyup', code);
    for (const code of codes) if (!held.includes(code)) press('keydown', code);
    held = codes;
  };
  const frame = (ms = 1000 / 60) => {
    now += ms;
    const batch = waiting;
    waiting = [];
    for (const callback of batch) callback(now);
  };
  /** 네모를 그리며 돈다. 보스가 멀면 그쪽으로 간다. */
  const steer = (run) => {
    const boss = run.enemies.find((enemy) => enemy.rank === 'boss');
    const chest = run.pickups.find((pickup) => pickup.kind === 'chest');
    const goal = chest ?? boss;
    if (goal && Math.hypot(goal.x - run.player.x, goal.y - run.player.y) > (chest ? 5 : 160)) {
      const codes = [];
      if (Math.abs(goal.x - run.player.x) > 6) codes.push(goal.x > run.player.x ? 'KeyD' : 'KeyA');
      if (Math.abs(goal.y - run.player.y) > 6) codes.push(goal.y > run.player.y ? 'KeyS' : 'KeyW');
      return codes;
    }
    return [['KeyD', 'KeyS', 'KeyA', 'KeyW'][Math.floor(run.time / 0.65) % 4]];
  };
  /** 가운데(center)를 도는 키. 몸에서 이만큼 떨어져 돌면 고리에 몸 전체가 든다. */
  const circle = (player, center) => {
    const [dx, dy] = [player.x - center.x, player.y - center.y];
    const gap = Math.hypot(dx, dy) || 1;
    const out = Math.max(-3, Math.min(3, (center.radius + 24 - gap) / 20));
    const angle = Math.atan2(dy * out + dx, dx * out - dy);
    const turn = Math.round(angle / (Math.PI / 4));
    const [x, y] = [Math.cos((turn * Math.PI) / 4), Math.sin((turn * Math.PI) / 4)];
    const codes = [];
    if (Math.abs(x) > 0.1) codes.push(x > 0 ? 'KeyD' : 'KeyA');
    if (Math.abs(y) > 0.1) codes.push(y > 0 ? 'KeyS' : 'KeyW');
    return codes;
  };
  const screen = () => document.getElementById('stage').dataset.screen;
  /** 연습장의 지금 걸음에서 갈 곳. 고리 만들기와 상자는 둘레를 돈다. */
  const practiceKeys = ({ practice, player, pickups }) => {
    if (practice.step === 'wrap') return circle(player, { ...practice, radius: 44 });
    if (practice.step === 'box') return circle(player, { ...practice, radius: 30 });
    const goal = practice.step === 'grow' ? (pickups[0] ?? practice) : practice;
    const codes = [];
    if (Math.abs(goal.x - player.x) > 6) codes.push(goal.x > player.x ? 'KeyD' : 'KeyA');
    if (Math.abs(goal.y - player.y) > 6) codes.push(goal.y > player.y ? 'KeyS' : 'KeyW');
    return codes;
  };
  window.drive = {
    screen,
    hold,
    frame,
    /** find가 찾은 것의 둘레를 통할 때까지 돈다. 닫힌 고리로 감싸면 true */
    wrap(id, find) {
      const seek = new Function('run', `return ${find}`);
      for (let count = 0; count < 60 * 40; count += 1) {
        const run = window.marginRun();
        if ((run.stats.wraps[id] ?? 0) > 0) {
          hold([]);
          return true;
        }
        run.player.invulnerable = 1;
        const center = seek(run);
        // 손놀림을 재는 것이 아니므로 쉬는 보스는 감쌀 때까지 쉬게 둔다.
        if (center?.phase === 'rest') center.timer = 1;
        hold(center ? circle(run.player, center) : steer(run));
        frame();
      }
      return false;
    },
    /** 연습장을 step 걸음이 끝날 때까지 한다. 다음 걸음에 갔으면 true */
    practice(step) {
      for (let count = 0; count < 60 * 30; count += 1) {
        const run = window.marginRun();
        if (run?.practice?.step !== step || screen() !== 'play') {
          hold([]);
          return true;
        }
        hold(practiceKeys(run));
        frame();
      }
      return false;
    },
    /** 판의 시계가 until초가 되거나 stop이 참이 될 때까지 */
    play(until, stop = '') {
      const done = stop ? new Function('run', `return ${stop}`) : () => false;
      blind = true;
      for (let count = 0; count < 4000; count += 1) {
        const run = window.marginRun();
        if (!run || screen() === 'result' || run.time >= until || done(run)) {
          blind = false;
          frame();
          return true;
        }
        run.player.invulnerable = 1;
        // 다 키우면 카드가 두 장뿐이다.
        if (screen() === 'choice') {
          press('keydown', `Digit${1 + (run.player.level % (run.choices?.length ?? 1))}`);
        } else hold(steer(run));
        // 게임이 한 번에 따라잡는 최대치(0.1초 = 6틱). 그리는 횟수를 줄여 빨리 본다.
        frame(100);
      }
      return false;
    },
  };
}
