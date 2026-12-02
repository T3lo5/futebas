import { describe, expect, it } from "vitest";
import { cn } from "./cn";

describe("cn", () => {
  it("mescla classes e resolve conflitos do Tailwind", () => {
    expect(cn("px-2", "px-4", undefined, "text-sm")).toBe("px-4 text-sm");
  });
});
