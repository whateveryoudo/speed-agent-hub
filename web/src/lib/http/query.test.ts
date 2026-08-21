import { describe, it, expect } from "vitest";
import { appendQueryParams } from "./query";

describe("appendQueryParams", () => {
  it("skips null/undefined/empty values", () => {
    const url = new URL("http://x/a");
    appendQueryParams(url, { a: "1", b: null, c: undefined, d: "" });
    expect(url.search).toBe("?a=1");
  });
});
