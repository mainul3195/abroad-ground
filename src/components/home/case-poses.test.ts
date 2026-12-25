import { describe, expect, it } from "vitest";
import { airport, arriving, casePose, handleUp, hatchOpen, ITEMS, jetPose, LAST, LAST_ITEM, lidOpen, loading, parked, rampAway, showing, stored, STOPS, zipOpen } from "./case-poses";

const items = Object.entries(ITEMS);
const steps = Array.from({ length: LAST * 100 + 1 }, (_, i) => i / 100);

describe("packing story", () => {
  it("starts zipped, opens empty, and ends zipped", () => {
    expect([zipOpen(0), lidOpen(0)]).toEqual([0, 0]);
    expect([zipOpen(1), lidOpen(1)]).toEqual([1, 1]);
    for (const [, item] of items) expect(arriving(1, item.stop)).toBe(0);
    expect(zipOpen(8)).toBeCloseTo(0);
    expect(lidOpen(8)).toBeCloseTo(0);
  });
  it("never opens the lid while the zip is closed", () => {
    for (const t of steps) if (lidOpen(t) > 0.12) expect(zipOpen(t)).toBeGreaterThan(0.9);
  });
  it("shows each item at its own stop with the others packed or still to come", () => {
    for (let stop = 2; stop <= LAST_ITEM; stop++) for (const [name, item] of items) {
      const inHand = arriving(stop, item.stop) - stored(stop, item.stop);
      expect(inHand, `${name} at ${STOPS[stop]}`).toBe(item.stop === stop ? 1 : 0);
      expect(showing(stop, item.stop)).toBe(item.stop === stop ? 1 : 0);
    }
  });
  it("closes the lid only after everything is inside", () => {
    for (const t of steps) if (t > 7 && lidOpen(t) < 0.98) for (const [, item] of items) expect(stored(t, item.stop)).toBeGreaterThan(0.95);
  });
  it("loads the case only while the plane is parked with its hatch open", () => {
    for (const t of steps) for (const wide of [true, false]) if (loading(t) > 0 && loading(t) < 1) {
      expect(hatchOpen(t)).toBeCloseTo(1);
      expect(rampAway(t)).toBeCloseTo(0);
      expect(jetPose(t, wide).p).toEqual(parked(wide).p);
    }
  });
  it("takes off after the hatch is shut", () => {
    expect(hatchOpen(9.56)).toBeCloseTo(0);
    expect(loading(9.56)).toBe(1);
    expect(airport(9)).toBe(1);
    expect(airport(LAST)).toBeCloseTo(0);
  });
  it("moves without jumps", () => {
    for (const wide of [true, false]) for (const t of steps.slice(1)) for (const f of [casePose, jetPose]) {
      const [a, b] = [f(t - 0.01, wide), f(t, wide)];
      expect(Math.hypot(...a.p.map((v, i) => v - b.p[i]))).toBeLessThan(0.3);
      expect(Math.abs(a.s - b.s)).toBeLessThan(0.05);
    }
  });
  it("keeps every progress value between 0 and 1", () => {
    for (const t of [-2, ...steps, 40]) for (const f of [zipOpen, lidOpen, handleUp, hatchOpen, airport, loading]) {
      expect(f(t)).toBeGreaterThanOrEqual(-1e-9);
      expect(f(t)).toBeLessThanOrEqual(1 + 1e-9);
    }
  });
});
