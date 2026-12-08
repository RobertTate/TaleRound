/* ===== label sides: which way a label reads from the point it hangs off, and which side of a ring it takes =====
   Pure geometry, kept apart from render.ts so it can be tested without a page.
   Angles are bearings in degrees, clockwise from the top of the circle (as everywhere else).
   dir 1 means the label points away from the centre (beat names, outside the ring); -1 means toward it (scene titles, inside). */

export type Anchor = 'start' | 'middle' | 'end';
export type Vert = 'up' | 'down' | 'level';
export interface Box { x1: number; x2: number; y1: number; y2: number }

const rad = (a: number) => a * Math.PI / 180;

// the text-anchor for a label at bearing a: on the right of where it's heading it starts at the point,
// on the left it ends there, and within `dead` of straight up or down it's centred
export function anchorAt(a: number, dir = 1, dead = .1): Anchor {
  const dx = dir * Math.sin(rad(a));
  return dx > dead ? 'start' : dx < -dead ? 'end' : 'middle';
}

// whether a label at bearing a grows upward, downward or sits level with its point (so it grows away from the ring)
export function vertAt(a: number, dir = 1): Vert {
  const dy = -dir * Math.cos(rad(a));
  return dy < -.3 ? 'up' : dy > .3 ? 'down' : 'level';
}

// the box a label of width w covers, given where it's anchored
export function boxAt(x: number, anchor: Anchor, w: number, y1: number, y2: number): Box {
  const x1 = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
  return { x1, x2: x1 + w, y1, y2 };
}

export const overlaps = (b: Box, boxes: Box[]) => boxes.some(o => b.x1 < o.x2 && b.x2 > o.x1 && b.y1 < o.y2 && b.y2 > o.y1);

// a subplot beat's label takes its preferred side of the ring if that's clear, else the other side if that's clear,
// else the preferred side anyway
export function pickSide<T extends { box: Box }>(pref: T, other: T, boxes: Box[]): T {
  return !overlaps(pref.box, boxes) ? pref : !overlaps(other.box, boxes) ? other : pref;
}
