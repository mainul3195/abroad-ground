import { describe, expect, it } from "vitest";
import { between, LAST, nearness, POSES, poseAt, STOPS, type Part } from "./case-poses";

const parts = Object.keys(POSES) as Part[];

describe("suitcase poses", () => {
  it("has one resting place per stop for every part", () => {
    for (const part of parts) expect(POSES[part]).toHaveLength(STOPS.length);
  });
  it("starts and ends with everything packed in the same place", () => {
    for (const part of parts) {
      const end = poseAt(part, LAST);
      const start = poseAt(part, 0);
      [...end.p, ...end.r, end.s].forEach((v, k) => expect(v).toBeCloseTo([...start.p, ...start.r, start.s][k], 6));
    }
  });
  it("rests exactly on each stop", () => {
    for (const part of parts) STOPS.forEach((_, i) => {
      const { p } = poseAt(part, i);
      p.forEach((v, k) => expect(v).toBeCloseTo(POSES[part][i].p[k], 6));
    });
  });
  it("shows only the chosen item at its stop", () => {
    const items = STOPS.slice(2, LAST) as unknown as Part[];
    for (let stop = 2; stop < LAST; stop++) {
      const inFrame = items.filter((name) => Math.abs(poseAt(name, stop).p[1]) < 3);
      expect(inFrame).toEqual([STOPS[stop]]);
    }
  });
  it("never jumps between neighbouring scroll positions", () => {
    for (const part of parts) for (let t = 0; t < LAST; t += 0.01) {
      const a = poseAt(part, t).p;
      const b = poseAt(part, t + 0.01).p;
      // The longest trip is 26 units, off screen; the easing peaks near 2.9 times average speed.
      expect(Math.hypot(...a.map((v, k) => v - b[k]))).toBeLessThan(0.8);
    }
  });
  it("copes with positions outside the story", () => {
    expect(between(-3).f).toBe(0);
    expect(between(99)).toEqual({ i: LAST - 1, f: 1 });
    expect(nearness(4, 4)).toBe(1);
    expect(nearness(5, 4)).toBe(0);
  });
});
