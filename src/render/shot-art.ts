/** 내 발사체의 그림. 무기와 완성형마다 하나. */
import type { Branch, WeaponId } from '../sim/types.ts';
import { COLOR } from './palette.ts';
import { disc, line, wobblyCircle } from './sketch.ts';
import type { Pen } from './sketch.ts';

/** 발사체 그림. 오른쪽으로 날아가는 모습을 원점에 그린다. */
export interface ShotLook {
  /** 그림 칸을 가르는 이름 */
  name: string;
  size: number;
  paint(pen: Pen): void;
  /** 0이면 날아가는 방향을 본다. 아니면 이 빠르기로 빙글빙글 돈다(rad/s). */
  spin?: number;
  /** 펜의 결을 온전히 입힌다. 없으면 절반만 입힌다. 가늘고 작은 것은 많이 휘면 꿈틀대 보인다. */
  rough?: boolean;
}

/** 굵은 선을 밑에 깔고 색 선을 얹는다. */
function outlined(pen: Pen, color: string, width: number, path: () => void): void {
  pen.strokeStyle = COLOR.paperBright;
  pen.lineWidth = width + 2.5;
  path();
  pen.strokeStyle = color;
  pen.lineWidth = width;
  path();
}

/** 심: 짙은 끝과 옅은 꼬리. 색연필은 꼬리가 제 색이다. */
function lead(radius: number, tail: string, tip: string, length: number): ShotLook {
  return {
    name: `lead:${radius}:${tail}:${tip}:${length}`,
    size: length * 2 + radius * 2 + 8,
    paint(pen) {
      pen.strokeStyle = tail;
      pen.lineWidth = radius * 1.4;
      line(pen, -length, 0, 2, 0);
      outlined(pen, tip, radius, () => line(pen, -length * 0.4, 0, radius + 2, 0));
    },
  };
}

/** 고무줄: 찌그러진 고리가 빙글 돈다. */
function rubber(radius: number): ShotLook {
  const reach = radius + 4;
  return {
    name: `rubber:${radius}`,
    rough: true,
    size: reach * 2 + 10,
    spin: 16,
    paint(pen) {
      outlined(pen, COLOR.teal, 2.6, () => {
        pen.beginPath();
        pen.ellipse(0, 0, reach, reach * 0.55, 0, 0, Math.PI * 2);
        pen.stroke();
      });
    },
  };
}

/** 새총: 고무줄을 뭉친 커다란 덩어리 */
function slingStone(radius: number): ShotLook {
  return {
    name: `sling:${radius}`,
    rough: true,
    size: radius * 2 + 14,
    spin: 7,
    paint(pen) {
      pen.fillStyle = COLOR.mineWash;
      wobblyCircle(pen, radius, 0.1, 31);
      pen.fill();
      outlined(pen, COLOR.teal, Math.max(2.5, radius * 0.18), () => {
        pen.stroke();
        for (const turn of [0, 1.1, 2.2]) {
          pen.beginPath();
          pen.ellipse(0, 0, radius, radius * 0.35, turn, 0, Math.PI * 2);
          pen.stroke();
        }
      });
    },
  };
}

/** 뭉치: 갈라지는 작은 팔자 고리 */
function twist(radius: number): ShotLook {
  const reach = radius + 3;
  return {
    name: `twist:${radius}`,
    size: reach * 2 + 10,
    spin: 20,
    paint(pen) {
      outlined(pen, COLOR.violet, 2.4, () => {
        for (const side of [-1, 1]) {
          disc(pen, (side * reach) / 2, 0, reach / 2);
          pen.stroke();
        }
      });
    },
  };
}

/** 스테이플러 심 */
function staple(radius: number, streak: boolean): ShotLook {
  const half = radius + 3;
  return {
    name: `staple:${radius}:${streak}`,
    size: half * 2 + (streak ? 36 : 12),
    paint(pen) {
      if (streak) {
        pen.strokeStyle = COLOR.mineSoft;
        pen.lineWidth = 2;
        line(pen, -16, 0, -5, 0);
      }
      outlined(pen, COLOR.ink, 2.4, () => {
        pen.beginPath();
        pen.moveTo(-3, -half);
        pen.lineTo(4, -half);
        pen.lineTo(4, half);
        pen.lineTo(-3, half);
        pen.stroke();
      });
    },
  };
}

/** 제본기: 집게가 날아간다. */
function binder(radius: number): ShotLook {
  const half = radius + 5;
  return {
    name: `binder:${radius}`,
    size: half * 2 + 22,
    paint(pen) {
      pen.fillStyle = COLOR.ink;
      pen.beginPath();
      pen.moveTo(-half, -half * 0.45);
      pen.lineTo(half * 0.6, -half);
      pen.lineTo(half * 0.6, half);
      pen.lineTo(-half, half * 0.45);
      pen.closePath();
      pen.fill();
      outlined(pen, COLOR.mine, 2, () => {
        for (const side of [-1, 1]) {
          pen.beginPath();
          pen.ellipse(half * 0.95, side * half * 0.4, half * 0.42, half * 0.22, 0, 0, Math.PI * 2);
          pen.stroke();
        }
      });
    },
  };
}

/** 종이비행기. 폭격기는 날개에 줄무늬가 있다. */
function airplane(length: number, striped: boolean): ShotLook {
  return {
    name: `plane:${length}:${striped}`,
    rough: true,
    size: length * 2.4 + 8,
    paint(pen) {
      pen.fillStyle = COLOR.paperBright;
      pen.strokeStyle = COLOR.mine;
      pen.lineWidth = 2;
      pen.beginPath();
      pen.moveTo(length, 0);
      pen.lineTo(-length, -length * 0.75);
      pen.lineTo(-length * 0.55, 0);
      pen.lineTo(-length, length * 0.75);
      pen.closePath();
      pen.fill();
      pen.stroke();
      line(pen, -length * 0.55, 0, length, 0);
      if (!striped) return;
      pen.lineWidth = 3;
      for (const side of [-1, 1]) {
        line(pen, -length * 0.45, side * length * 0.12, -length * 0.62, side * length * 0.5);
        line(pen, -length * 0.15, side * length * 0.08, -length * 0.3, side * length * 0.36);
      }
    },
  };
}

/** 압정 상자에서 튀어 나온 압정 */
function flyingTack(radius: number): ShotLook {
  const head = radius + 1;
  return {
    name: `flytack:${radius}`,
    size: head * 2 + 24,
    paint(pen) {
      outlined(pen, COLOR.ink, 2, () => line(pen, 0, 0, head + 7, 0));
      pen.fillStyle = COLOR.mine;
      pen.strokeStyle = COLOR.ink;
      pen.lineWidth = 1.5;
      disc(pen, -2, 0, head);
      pen.fill();
      pen.stroke();
    },
  };
}

/** 모르는 무기의 발사체는 기본 동그라미다. */
function plainShot(radius: number): ShotLook {
  return {
    name: `plain:${radius}`,
    size: radius * 2 + 8,
    paint(pen) {
      pen.fillStyle = COLOR.mine;
      pen.strokeStyle = COLOR.ink;
      pen.lineWidth = 1.5;
      disc(pen, 0, 0, radius);
      pen.fill();
      pen.stroke();
    },
  };
}

const PENCIL_COLORS = [COLOR.mine, COLOR.violet, COLOR.teal];

type LookOf = (radius: number, evolution: Branch | null, id: number) => ShotLook;

const LOOKS: Partial<Record<WeaponId, LookOf>> = {
  pencil(radius, evolution, id) {
    if (evolution === 'A') return lead(radius * 0.7, COLOR.mineSoft, COLOR.ink, 24);
    if (evolution === 'B') {
      const color = PENCIL_COLORS[id % PENCIL_COLORS.length];
      return lead(radius * 1.15, color, color, 22);
    }
    return lead(radius, COLOR.mineSoft, COLOR.ink, 18);
  },
  band(radius, evolution) {
    if (evolution === 'A') return slingStone(Math.max(12, radius));
    return evolution === 'B' ? twist(radius) : rubber(radius);
  },
  stapler(radius, evolution) {
    if (evolution === 'B') return binder(radius);
    return staple(radius, evolution === 'A');
  },
  plane(radius, evolution) {
    if (evolution === 'B') return airplane(Math.max(22, radius * 3), true);
    return airplane(evolution === 'A' ? 9 : Math.max(13, radius * 2), false);
  },
  tack: (radius) => flyingTack(radius),
};

export function shotLook(
  weapon: WeaponId,
  radius: number,
  evolution: Branch | null,
  id: number,
): ShotLook {
  const size = Math.max(2, Math.round(radius * 2) / 2);
  const look = LOOKS[weapon];
  return look ? look(size, evolution, id) : plainShot(size);
}
