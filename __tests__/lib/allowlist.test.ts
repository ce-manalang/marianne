import { isAllowedEmail, parseAllowlist } from "@/lib/auth/allowlist";

describe("parseAllowlist", () => {
  it("splits, trims and lowercases", () => {
    expect(parseAllowlist(" Me@Example.com , other@example.com,, ")).toEqual([
      "me@example.com",
      "other@example.com",
    ]);
  });

  it("returns an empty list when unset", () => {
    expect(parseAllowlist(undefined)).toEqual([]);
    expect(parseAllowlist("")).toEqual([]);
  });
});

describe("isAllowedEmail", () => {
  const list = "me@example.com";

  it("allows a listed email regardless of case and spaces", () => {
    expect(isAllowedEmail("  ME@example.com ", list)).toBe(true);
  });

  it("rejects an unlisted email", () => {
    expect(isAllowedEmail("stranger@example.com", list)).toBe(false);
  });

  it("rejects everyone when the list is empty", () => {
    expect(isAllowedEmail("me@example.com", "")).toBe(false);
    expect(isAllowedEmail("me@example.com", undefined)).toBe(false);
  });

  it("rejects missing emails", () => {
    expect(isAllowedEmail(undefined, list)).toBe(false);
    expect(isAllowedEmail(null, list)).toBe(false);
  });
});
