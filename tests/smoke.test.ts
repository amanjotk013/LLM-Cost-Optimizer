import { describe, expect, it } from "vitest";

describe("scaffold", () => {
  it("runs Vitest in TypeScript strict mode", () => {
    const appName: string = "TokenDiet";
    expect(appName).toBe("TokenDiet");
  });
});
