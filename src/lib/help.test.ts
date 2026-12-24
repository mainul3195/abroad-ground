import { describe, expect, it } from "vitest";
import { EMPTY_REQUEST, helpEmail, missing } from "./help";

const filled = { ...EMPTY_REQUEST, nationality: "Bangladesh", level: "Master's", subject: "Water & soil science", needs: ["Finding funding", "Checking my documents"], message: "Line one\nLine two?" };

describe("help request", () => {
  it("keeps every answer, and leaves out empty ones", () => {
    const { body } = helpEmail(filled);
    expect(body).toContain("Nationality: Bangladesh");
    expect(body).toContain("I need help with: Finding funding; Checking my documents");
    expect(body).not.toContain("Name:");
  });
  it("survives symbols and new lines in the address", () => {
    const { mailto, gmail, body, subject } = helpEmail(filled);
    const q = new URLSearchParams(mailto.split("?")[1]);
    expect(q.get("body")).toBe(body.replace(/\n/g, "\r\n"));
    expect(q.get("subject")).toBe(subject);
    expect(new URL(gmail).searchParams.get("body")).toBe(body);
  });
  it("asks for the three answers we cannot do without", () => {
    expect(missing(EMPTY_REQUEST)).toEqual(["nationality", "level", "subject"]);
    expect(missing(filled)).toEqual([]);
  });
});
