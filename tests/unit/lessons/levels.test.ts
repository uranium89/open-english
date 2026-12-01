import { describe, expect, it } from "vitest";

import {
  LEVELS,
  isLevelCode,
  levelName,
  parseLevelParam,
} from "@/lib/lessons/levels";

describe("levels", () => {
  it("lists the six CEFR levels in curriculum order", () => {
    expect(LEVELS).toEqual(["A1", "A2", "B1", "B2", "C1", "C2"]);
  });

  it("renders a level as code then friendly label", () => {
    expect(levelName("A1")).toBe("A1 — Beginner");
    expect(levelName("B1")).toBe("B1 — Intermediate");
    expect(levelName("C2")).toBe("C2 — Proficient");
  });

  it("recognises only real level codes", () => {
    expect(isLevelCode("A1")).toBe(true);
    expect(isLevelCode("C2")).toBe(true);
    expect(isLevelCode("A3")).toBe(false);
    expect(isLevelCode("a1")).toBe(false);
    expect(isLevelCode(undefined)).toBe(false);
  });
});

describe("parseLevelParam", () => {
  it("accepts a known level from the URL", () => {
    expect(parseLevelParam("A1")).toBe("A1");
    expect(parseLevelParam("b2")).toBe("B2");
    expect(parseLevelParam(" C1 ")).toBe("C1");
  });

  it("treats missing or unknown levels as 'all levels'", () => {
    expect(parseLevelParam(undefined)).toBeNull();
    expect(parseLevelParam("")).toBeNull();
    expect(parseLevelParam("Z9")).toBeNull();
    expect(parseLevelParam("beginner")).toBeNull();
  });

  it("uses the first value when the param is repeated", () => {
    expect(parseLevelParam(["A2", "B1"])).toBe("A2");
    expect(parseLevelParam([])).toBeNull();
  });
});
