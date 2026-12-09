import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SubBeat, Subplot } from './types';

// model.ts reads the open story from the store; give it one story object, without the rest of the app,
// and reset that object before each test
vi.mock('./store', () => ({ story: {} }));
const { story } = await import('./store');
const M = await import('./model');
const { BEATS, BK } = await import('./template');

let n = 0;
const sb = (k: string, s: number, e: number, extra: Partial<SubBeat> = {}): SubBeat =>
  ({ id: 'sb' + n++, k, s, e, text: '', notes: '', next: '', scenes: [], cast: [], ...extra });
const sub = (beats: SubBeat[], extra: Partial<Subplot> = {}): Subplot => ({ id: 'sp' + n++, name: 'Sub', lead: '', col: '#000', notes: '', beats, ...extra });

beforeEach(() => {
  const beats: any = {};
  for (const b of BEATS) beats[b.k] = { text: '', notes: '', next: '', scenes: [], cast: [] };
  Object.assign(story, { title: 'Test', acts: [], beats, chars: [], subs: [] });
});

describe('the template circle', () => {
  it('has 16 beats of 22.5° each, end to end from the top, four to an act', () => {
    expect(BEATS).toHaveLength(16);
    BEATS.forEach((b, i) => {
      expect(b.i).toBe(i);
      expect(b.s).toBeCloseTo(22.5 * i);
      expect(b.e).toBeCloseTo(22.5 * (i + 1));
      expect(b.a).toBeCloseTo((b.s + b.e) / 2);
      expect(b.act).toBe(Math.floor(i / 4));
    });
  });

  it('pairs mirrored beats both ways', () => {
    for (const b of BEATS) if (b.mir) expect(BK[b.mir].mir, b.n).toBe(b.k);
  });
});

describe('placing a new subplot beat', () => {
  it('starts on its main-plot twin, a degree in from each end', () => {
    const sp = sub([]);
    expect(M.placeSb(sp, 'trials')).toEqual([BK.trials.s + 1, BK.trials.e - 1]);
    expect(M.placeSb(sp, 'call')).toEqual([1, 21.5]);
    expect(M.placeSb(sp, 'equilibrium')).toEqual([338.5, 359]);
  });

  it('is trimmed so it does not overlap the beats before and after it in the subplot', () => {
    const sp = sub([sb('call', 10, 100), sb('ordeal', 105, 170)]);
    expect(M.placeSb(sp, 'trials')).toEqual([100, 105]);
    const sp2 = sub([sb('call', 10, 100)]);
    expect(M.placeSb(sp2, 'trials')).toEqual([100, BK.trials.e - 1]);
  });

  it('goes by template order, not by time, to find its neighbours', () => {
    // the subplot's Defining Ordeal lands early, during the hero's Departure
    const sp = sub([sb('call', 5, 30), sb('ordeal', 70, 85)]);
    const [s, e] = M.placeSb(sp, 'hope');   // between call and ordeal, so it has to fit in 30..70
    expect(s).toBeGreaterThanOrEqual(30);
    expect(e).toBeLessThanOrEqual(70);
    expect(e - s).toBeGreaterThanOrEqual(M.MINW);
  });

  it('centres a 16° beat in the gap when its twin is out of reach', () => {
    // call has been dragged late, so trials can't sit on its twin (90..112.5): it goes midway between 200 and 360
    const sp = sub([sb('call', 180, 200)]);
    expect(M.placeSb(sp, 'trials')).toEqual([272, 288]);
  });

  it('fills a gap narrower than 16°, and never runs past a neighbour', () => {
    const sp = sub([sb('trials', 90, 110), sb('demons', 112, 150)]);
    expect(M.placeSb(sp, 'hope')).toEqual([110, 112]);
    const sp2 = sub([sb('call', 180, 200), sb('ordeal', 210, 300)]);
    expect(M.placeSb(sp2, 'trials')).toEqual([200, 210]);
  });

  it('is never shorter than the minimum when there is room for it', () => {
    for (const b of BEATS) {
      const [s, e] = M.placeSb(sub([]), b.k);
      expect(e - s, b.n).toBeGreaterThanOrEqual(M.MINW);
      expect(s).toBeGreaterThanOrEqual(0);
      expect(e).toBeLessThanOrEqual(360);
    }
  });
});

describe('subplot beat order and limits', () => {
  it('sorts a subplot by template order', () => {
    const sp = sub([sb('ordeal', 0, 10), sb('call', 20, 30), sb('trials', 40, 50)]);
    M.sortSub(sp);
    expect(sp.beats.map(x => x.k)).toEqual(['call', 'trials', 'ordeal']);
  });

  it('lets a beat stretch only as far as its neighbours, or the ends of the circle', () => {
    const a = sb('call', 10, 40), b = sb('trials', 60, 90), c = sb('ordeal', 120, 160), sp = sub([a, b, c]);
    expect(M.subLimits(sp, a)).toEqual([0, 60]);
    expect(M.subLimits(sp, b)).toEqual([40, 120]);
    expect(M.subLimits(sp, c)).toEqual([90, 360]);
  });

  it('counts two beats as touching when there is less than a quarter of a degree between them', () => {
    expect(M.touches(sb('call', 0, 40), sb('aid', 40, 60))).toBe(true);
    expect(M.touches(sb('call', 0, 40), sb('aid', 40.2, 60))).toBe(true);
    expect(M.touches(sb('call', 0, 40), sb('aid', 40.25, 60))).toBe(false);
    expect(M.touches(undefined, sb('aid', 40, 60))).toBe(false);
    expect(M.touches(sb('call', 0, 40), undefined)).toBe(false);
  });
});

describe('what a subplot beat runs alongside', () => {
  it('lists the main beats it overlaps, ignoring a shared edge', () => {
    expect(M.during(sb('ordeal', 80, 100)).map(b => b.k)).toEqual(['departure', 'trials']);
    expect(M.during(sb('ordeal', 90, 112.5)).map(b => b.k)).toEqual(['trials']);
    expect(M.during(sb('ordeal', 0, 360))).toHaveLength(16);
  });

  it('names that stretch', () => {
    expect(M.duringText(sb('ordeal', 92, 110))).toBe('Trials & Revelations');
    expect(M.duringText(sb('ordeal', 80, 140))).toBe('Departure → Overcoming Inner Demons');
    expect(M.duringText(sb('ordeal', 400, 410))).toBe('');
  });

  it('notices when it lands on its own twin or on its mirror', () => {
    expect(M.echoOf(sb('trials', 92, 110))).toBe('same');
    expect(M.echoOf(sb('call', BK.equilibrium.s + 1, BK.equilibrium.e - 1))).toBe('mirror');
    expect(M.echoOf(sb('aid', BK.friends.s + 1, BK.friends.e - 1))).toBe('mirror');
    expect(M.echoOf(sb('trials', 200, 210))).toBeNull();
  });

  it('finds every subplot beat that runs alongside a main beat', () => {
    const x1 = sb('ordeal', 80, 100), x2 = sb('call', 100, 140), x3 = sb('aid', 200, 220);
    const s1 = sub([x1]), s2 = sub([x2, x3]);
    story.subs.push(s1, s2);
    expect(M.concurrent(BK.trials)).toEqual([{ sp: s1, x: x1 }, { sp: s2, x: x2 }]);
    expect(M.concurrent(BK.departure)).toEqual([{ sp: s1, x: x1 }]);
    expect(M.concurrent(BK.call)).toEqual([]);
  });

  it('has a midpoint and a span shaped like a main beat', () => {
    const x = sb('call', 30, 50);
    expect(M.midOf(x)).toBe(40);
    expect(M.spanOf(x)).toEqual({ s: 30, e: 50, a: 40 });
  });
});

describe('finding things in the story', () => {
  it('finds a subplot beat, and a scene on the main plot or in a subplot', () => {
    const x = sb('ordeal', 80, 100, { scenes: [{ id: 'sc2', title: 'In the subplot', notes: '' }] }), sp = sub([sb('call', 0, 20), x]);
    story.subs.push(sp);
    story.beats.trials.scenes.push({ id: 'sc1', title: 'On the main plot', notes: '' });
    expect(M.findSb(x.id)).toEqual({ sp, x, j: 1 });
    expect(M.findSb('nope')).toBeNull();
    expect(M.findScene('sc1')).toMatchObject({ b: BK.trials, j: 0 });
    expect(M.findScene('sc2')).toMatchObject({ b: BK.ordeal, j: 0, sp, x });
    expect(M.findScene('nope')).toBeNull();
    expect(M.nextHolder('sb:' + x.id)).toBe(x);
    expect(M.nextHolder('trials')).toBe(story.beats.trials);
  });
});
