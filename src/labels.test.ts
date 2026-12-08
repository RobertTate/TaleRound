import { describe, expect, it } from 'vitest';
import { anchorAt, boxAt, overlaps, pickSide, vertAt } from './labels';
import { BEATS } from './template';

describe('which way a label reads', () => {
  it('starts at its point on the right of the circle, ends there on the left, and centres at the top and bottom', () => {
    expect(anchorAt(90)).toBe('start');
    expect(anchorAt(270)).toBe('end');
    expect(anchorAt(0)).toBe('middle');
    expect(anchorAt(180)).toBe('middle');
  });

  it('flips when the label points toward the centre', () => {
    expect(anchorAt(90, -1)).toBe('end');
    expect(anchorAt(270, -1)).toBe('start');
    expect(anchorAt(0, -1)).toBe('middle');
  });

  it('stays centred within the dead zone either side of the top and bottom', () => {
    // sin(5°) ≈ .087, inside the beat labels' .1; sin(10°) ≈ .17, outside it but inside the scene labels' .3
    expect(anchorAt(5)).toBe('middle');
    expect(anchorAt(355)).toBe('middle');
    expect(anchorAt(10)).toBe('start');
    expect(anchorAt(350)).toBe('end');
    expect(anchorAt(10, -1, .3)).toBe('middle');
    expect(anchorAt(185, 1, .1)).toBe('middle');
  });

  it('puts every beat name on the outer side of its node and every scene title on the inner side', () => {
    for (const b of BEATS) {
      const out = anchorAt(b.a), inn = anchorAt(b.a, -1);
      if (b.a < 180) expect([out, inn], b.n).toEqual(['start', 'end']);
      else expect([out, inn], b.n).toEqual(['end', 'start']);
    }
  });
});

describe('which way a label grows', () => {
  it('grows away from the ring: up at the top, down at the bottom, level at the sides', () => {
    expect(vertAt(0)).toBe('up');
    expect(vertAt(180)).toBe('down');
    expect(vertAt(90)).toBe('level');
    expect(vertAt(270)).toBe('level');
  });

  it('turns over for labels inside the ring', () => {
    expect(vertAt(0, -1)).toBe('down');
    expect(vertAt(180, -1)).toBe('up');
    expect(vertAt(90, -1)).toBe('level');
  });

  it('switches from level at about 72° from the top (cos = .3)', () => {
    expect(vertAt(70)).toBe('up');
    expect(vertAt(75)).toBe('level');
    expect(vertAt(105)).toBe('level');
    expect(vertAt(110)).toBe('down');
  });
});

describe('label boxes', () => {
  it('cover the right stretch for each anchor', () => {
    expect(boxAt(100, 'start', 40, 0, 10)).toEqual({ x1: 100, x2: 140, y1: 0, y2: 10 });
    expect(boxAt(100, 'end', 40, 0, 10)).toEqual({ x1: 60, x2: 100, y1: 0, y2: 10 });
    expect(boxAt(100, 'middle', 40, 0, 10)).toEqual({ x1: 80, x2: 120, y1: 0, y2: 10 });
  });

  it('overlap only when they share some area, not just an edge', () => {
    const a = boxAt(0, 'start', 10, 0, 10);
    expect(overlaps(a, [])).toBe(false);
    expect(overlaps(a, [boxAt(5, 'start', 10, 5, 15)])).toBe(true);
    expect(overlaps(a, [boxAt(10, 'start', 10, 0, 10)])).toBe(false);   // side by side
    expect(overlaps(a, [boxAt(0, 'start', 10, 10, 20)])).toBe(false);   // stacked
    expect(overlaps(a, [boxAt(50, 'start', 10, 0, 10), boxAt(-5, 'start', 10, -5, 5)])).toBe(true);
  });
});

describe('which side of a subplot ring a label takes', () => {
  const inner = { side: 'inner', box: boxAt(0, 'start', 20, 0, 10) };
  const outer = { side: 'outer', box: boxAt(0, 'start', 20, 40, 50) };
  const onInner = boxAt(10, 'start', 20, 5, 15), onOuter = boxAt(10, 'start', 20, 45, 55);

  it('takes its preferred side when that side is clear', () => {
    expect(pickSide(inner, outer, []).side).toBe('inner');
    expect(pickSide(outer, inner, []).side).toBe('outer');
    expect(pickSide(inner, outer, [onOuter]).side).toBe('inner');
  });

  it('moves to the other side when the preferred side would run into something', () => {
    expect(pickSide(inner, outer, [onInner]).side).toBe('outer');
    expect(pickSide(outer, inner, [onOuter]).side).toBe('inner');
  });

  it('stays on its preferred side when both are blocked', () => {
    expect(pickSide(inner, outer, [onInner, onOuter]).side).toBe('inner');
    expect(pickSide(outer, inner, [onInner, onOuter]).side).toBe('outer');
  });
});
