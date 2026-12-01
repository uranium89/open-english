import { describe, expect, it } from "vitest";

import { safeCallbackUrl } from "@/lib/safe-callback";

describe("safeCallbackUrl", () => {
  it("keeps same-origin relative paths", () => {
    expect(safeCallbackUrl("/dashboard")).toBe("/dashboard");
    expect(safeCallbackUrl("/progress?week=2")).toBe("/progress?week=2");
  });

  it("falls back for absolute and protocol-relative URLs", () => {
    expect(safeCallbackUrl("https://evil.example")).toBe("/dashboard");
    expect(safeCallbackUrl("http://evil.example/path")).toBe("/dashboard");
    expect(safeCallbackUrl("//evil.example")).toBe("/dashboard");
    expect(safeCallbackUrl("///evil.example")).toBe("/dashboard");
  });

  it("rejects backslash and control-character tricks", () => {
    expect(safeCallbackUrl("/\\evil.example")).toBe("/dashboard");
    expect(safeCallbackUrl("/\tevil")).toBe("/dashboard");
  });

  it("uses a custom fallback and handles junk input", () => {
    expect(safeCallbackUrl(undefined, "/")).toBe("/");
    expect(safeCallbackUrl("javascript:alert(1)", "/")).toBe("/");
    expect(safeCallbackUrl("", "/")).toBe("/");
    expect(safeCallbackUrl(42, "/")).toBe("/");
  });
});
