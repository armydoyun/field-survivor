/** 화면의 라인 보일 점검: 어느 장에서도 묶음마다 정확히 한 장만 보이고, 줄이면 첫 장에서 멈춘다. */

/**
 * data-boil의 세 값에서 어긋난 것의 수. 한 번에(같은 틱에서) 바꿔 보므로 박자 타이머가 끼어들지 않는다.
 * calm이면 화면과 전투 정보에 calm을 달아 보고 되돌린다.
 */
function inspect(calm) {
  const stage = document.getElementById('stage');
  const roots = [...stage.querySelectorAll(':scope > :is(.screen, .hud)')];
  const before = { boil: stage.dataset.boil, calm: roots.map((r) => r.classList.contains('calm')) };
  if (calm) for (const root of roots) root.classList.add('calm');
  const shown = (item) => {
    const { display, visibility } = getComputedStyle(item);
    return display !== 'none' && visibility === 'visible' && item.getClientRects().length > 0;
  };
  const groups = [];
  for (const owner of new Set([...stage.querySelectorAll('.boil')].map((c) => c.parentElement))) {
    for (const kind of [':not(.pen-focus)', '.pen-focus']) {
      const layers = [...owner.querySelectorAll(`:scope > .boil${kind}`)];
      // 숨은 화면과 초점이 없는 것은 한 장도 보이지 않는다.
      if (layers.some((layer) => layer.getClientRects().length > 0)) groups.push(layers);
    }
  }
  const icons = [...stage.querySelectorAll('.icon')].filter((icon) => icon.checkVisibility());
  const wrong = [];
  for (const frame of [0, 1, 2]) {
    stage.dataset.boil = String(frame);
    const expected = calm ? 0 : frame;
    for (const layers of groups) {
      const on = layers.flatMap((layer, index) => (shown(layer) ? [index] : []));
      if (on.join() !== String(expected)) {
        wrong.push(`${layers[0].parentElement.className}: ${frame}에서 [${on}]`);
      }
    }
    for (const icon of icons) {
      const at = getComputedStyle(icon).objectPosition;
      if (parseFloat(at) !== expected * 50) wrong.push(`아이콘: ${frame}에서 ${at}`);
    }
  }
  stage.dataset.boil = before.boil;
  roots.forEach((root, index) => root.classList.toggle('calm', before.calm[index]));
  return { groups: groups.length, icons: icons.length, wrong };
}

export async function boiling({ page, check }, name) {
  const calmSet = await page.evaluate(
    () => document.querySelector('#stage > .screen.calm') !== null,
  );
  const usual = calmSet ? null : await page.evaluate(inspect, false);
  const calm = await page.evaluate(inspect, true);
  const wrong = [...(usual?.wrong ?? []), ...calm.wrong];
  check(
    `라인 보일은 한 장씩이고 줄이면 멈춘다: ${name}`,
    wrong.length === 0,
    wrong.slice(0, 3).join(' / ') || `${calm.groups}묶음, 아이콘 ${calm.icons}`,
  );
}
