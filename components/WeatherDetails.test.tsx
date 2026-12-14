import { describe, it, expect } from "vitest";
import { conditionWash, sunAlong } from "./WeatherDetails";

describe("conditionWash", () => {
  // #485: the snow test ran first and took in 71–86, so rain showers
  // (80–82) got the brighter snow wash.
  it("gives rain showers the rain wash and snow showers the snow wash", () => {
    const rain = conditionWash(61, true);
    const snow = conditionWash(71, true);
    expect(rain).not.toBe(snow);
    for (const code of [80, 81, 82]) expect(conditionWash(code, true)).toBe(rain);
    for (const code of [85, 86]) expect(conditionWash(code, true)).toBe(snow);
  });
});

// #959: at night the sun sat at sunrise on the arc.
describe("sunAlong", () => {
  const sunrise = 7 * 60 + 12;
  const sunset = 16 * 60 + 48;
  it("puts the sun along the arc by day", () => {
    expect(sunAlong(sunrise, sunset, sunrise)).toBe(0);
    expect(sunAlong(sunrise, sunset, (sunrise + sunset) / 2)).toBe(0.5);
    expect(sunAlong(sunrise, sunset, sunset)).toBe(1);
  });
  it("shows no sun before sunrise or after sunset", () => {
    expect(sunAlong(sunrise, sunset, 50)).toBeNull();
    expect(sunAlong(sunrise, sunset, 21 * 60 + 49)).toBeNull();
  });
});
