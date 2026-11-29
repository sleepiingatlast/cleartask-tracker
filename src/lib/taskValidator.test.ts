import { describe, expect, it } from "vitest";

import { calculateUrgency, evaluateTaskSubmission, validateTaskInput } from "./taskValidator";

const base = { title: "Ship it", hoursLeft: "100" };

function code(input: Parameters<typeof validateTaskInput>[0]) {
  const r = validateTaskInput(input);
  return r.ok ? "OK" : r.code;
}

describe("validateTaskInput", () => {
  it("trims the title and strips a leading # from the tag", () => {
    const r = validateTaskInput({ ...base, title: "  Ship it  ", tag: "#work_1" });
    expect(r).toEqual({ ok: true, value: { title: "Ship it", priority: undefined, tag: "work_1", hoursLeft: 100 } });
  });
  it("rejects an empty or whitespace title", () => {
    expect(code({ ...base, title: "   " })).toBe("INVALID_TITLE");
  });
  it("rejects a title over 60 characters", () => {
    expect(code({ ...base, title: "a".repeat(61) })).toBe("TITLE_TOO_LONG");
    expect(code({ ...base, title: "a".repeat(60) })).toBe("OK");
  });
  it("rejects an invalid priority and accepts any case", () => {
    expect(code({ ...base, priority: "urgent" })).toBe("INVALID_PRIORITY");
    expect(code({ ...base, priority: "High" })).toBe("OK");
  });
  it.each(["", "abc", "0", "-5", "241"])("rejects hoursLeft %j", (h) => {
    expect(code({ ...base, hoursLeft: h })).toBe("INVALID_HOURS");
  });
  it("accepts hoursLeft at the bounds", () => {
    expect(code({ ...base, hoursLeft: "1" })).toBe("OK");
    expect(code({ ...base, hoursLeft: 240 })).toBe("OK");
  });
  it("rejects a tag with characters outside [a-zA-Z0-9_-]", () => {
    expect(code({ ...base, tag: "work stuff" })).toBe("INVALID_TAG");
    expect(code({ ...base, tag: "a.b" })).toBe("INVALID_TAG");
  });
});

describe("calculateUrgency", () => {
  it("is Urgent at <= 24h or high priority", () => {
    expect(calculateUrgency(24)).toBe("Urgent");
    expect(calculateUrgency(200, "high")).toBe("Urgent");
  });
  it("is Normal at <= 72h or medium priority", () => {
    expect(calculateUrgency(25)).toBe("Normal");
    expect(calculateUrgency(72, "low")).toBe("Normal");
    expect(calculateUrgency(200, "medium")).toBe("Normal");
  });
  it("is Later otherwise", () => {
    expect(calculateUrgency(73)).toBe("Later");
    expect(calculateUrgency(240, "low")).toBe("Later");
  });
});

describe("evaluateTaskSubmission", () => {
  it("rejects with code and message", () => {
    expect(evaluateTaskSubmission({ ...base, hoursLeft: "x" })).toMatchObject({
      status: "REJECTED",
      code: "INVALID_HOURS",
      urgency: null,
    });
  });
  it("accepts with urgency", () => {
    expect(evaluateTaskSubmission({ ...base, hoursLeft: "10" })).toMatchObject({
      status: "ACCEPTED",
      code: "OK",
      urgency: "Urgent",
    });
  });
});
