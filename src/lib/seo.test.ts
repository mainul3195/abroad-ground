import { describe as group, expect, it } from "vitest";
import { breadcrumbs, describe, pageTitle, plural } from "./seo";
import { inPlace } from "./places";

group("search texts", () => {
  it("adds the site name only where it fits", () => {
    expect(pageTitle("Study in Germany").absolute).toBe("Study in Germany | Abroad Ground");
    expect(pageTitle("x".repeat(55)).absolute).toBe("x".repeat(55));
  });
  it("keeps whole sentences and skips missing ones", () => {
    expect(describe("One.", undefined, false, "Two.")).toBe("One. Two.");
    expect(describe("a".repeat(150), "This would be too long.")).toBe("a".repeat(150));
  });
  it("counts in plain words", () => expect([plural(1, "university", "universities"), plural(3, "scholarship")]).toEqual(["1 university", "3 scholarships"]));
  it("puts names into sentences", () => expect(["US", "DE", "BS"].map(inPlace)).toEqual(["the United States", "Germany", "the Bahamas"]));
  it("numbers breadcrumbs with full addresses", () => expect(breadcrumbs([{ name: "Home", path: "/" }]).itemListElement[0]).toMatchObject({ position: 1, item: "https://abroadground.com/" }));
});
