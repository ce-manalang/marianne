import { safeNextPath } from "@/lib/auth/safe-redirect";

describe("safeNextPath", () => {
  it("keeps same-site paths", () => {
    expect(safeNextPath("/projects/1?tab=todos")).toBe("/projects/1?tab=todos");
  });

  it.each([
    ["https://evil.example", "absolute URL"],
    ["//evil.example", "protocol-relative URL"],
    ["/\\evil.example", "backslash trick"],
    ["projects", "relative path"],
    ["javascript:alert(1)", "javascript: URL"],
  ])("falls back for %s (%s)", (input) => {
    expect(safeNextPath(input)).toBe("/");
  });

  it("falls back when empty", () => {
    expect(safeNextPath(null)).toBe("/");
    expect(safeNextPath("", "/login")).toBe("/login");
  });
});
