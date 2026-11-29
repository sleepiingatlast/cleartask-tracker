/**
 * Task Input Validator & Deadline Urgency Checker.
 * Pure functions: no React, no browser APIs, no mutation.
 */
import { PRIORITIES, type Priority } from "./tasks/types";

export const VALIDATOR_MAX_TITLE = 60;
export const MIN_HOURS = 1;
export const MAX_HOURS = 240;

export type ValidationCode =
  | "OK"
  | "INVALID_TITLE"
  | "TITLE_TOO_LONG"
  | "INVALID_PRIORITY"
  | "INVALID_HOURS"
  | "INVALID_TAG";

export type Urgency = "Urgent" | "Normal" | "Later";

/** Raw values as they come from the form. */
export interface RawTaskInput {
  title: string;
  priority?: string | undefined;
  tag?: string | undefined;
  hoursLeft: string | number;
}

export interface CleanTaskInput {
  title: string;
  priority?: Priority | undefined;
  tag?: string | undefined;
  hoursLeft: number;
}

export type ValidationResult =
  | { ok: true; value: CleanTaskInput }
  | { ok: false; code: Exclude<ValidationCode, "OK">; message: string };

export interface TaskSubmission {
  status: "ACCEPTED" | "REJECTED";
  code: ValidationCode;
  urgency: Urgency | null;
  message: string;
  value?: CleanTaskInput;
}

const TAG_PATTERN = /^[a-zA-Z0-9_-]+$/;

function fail(code: Exclude<ValidationCode, "OK">, message: string): ValidationResult {
  return { ok: false, code, message };
}

export function validateTaskInput(input: RawTaskInput): ValidationResult {
  const title = input.title.trim();
  if (title === "") return fail("INVALID_TITLE", "Title can't be empty.");
  if (title.length > VALIDATOR_MAX_TITLE) {
    return fail("TITLE_TOO_LONG", `Title must be ${VALIDATOR_MAX_TITLE} characters or fewer.`);
  }

  // Priority is optional; matched case-insensitively ("High" -> "high").
  const rawPriority = (input.priority ?? "").trim().toLowerCase();
  let priority: Priority | undefined;
  if (rawPriority !== "") {
    if (!(PRIORITIES as readonly string[]).includes(rawPriority)) {
      return fail("INVALID_PRIORITY", "Priority must be Low, Medium or High.");
    }
    priority = rawPriority as Priority;
  }

  const hoursText = String(input.hoursLeft).trim();
  const hoursLeft = hoursText === "" ? Number.NaN : Number(hoursText);
  if (!Number.isFinite(hoursLeft) || hoursLeft <= 0 || hoursLeft > MAX_HOURS) {
    return fail("INVALID_HOURS", `Hours left must be a number from ${MIN_HOURS} to ${MAX_HOURS}.`);
  }

  const rawTag = (input.tag ?? "").trim().replace(/^#+/, "");
  let tag: string | undefined;
  if (rawTag !== "") {
    if (!TAG_PATTERN.test(rawTag)) {
      return fail("INVALID_TAG", "Tag may only use letters, numbers, _ and -.");
    }
    tag = rawTag;
  }

  return { ok: true, value: { title, priority, tag, hoursLeft } };
}

export function calculateUrgency(hoursLeft: number, priority?: Priority): Urgency {
  if (hoursLeft <= 24 || priority === "high") return "Urgent";
  if (hoursLeft <= 72 || priority === "medium") return "Normal";
  return "Later";
}

export function evaluateTaskSubmission(input: RawTaskInput): TaskSubmission {
  const result = validateTaskInput(input);
  if (!result.ok) {
    return { status: "REJECTED", code: result.code, urgency: null, message: result.message };
  }
  const urgency = calculateUrgency(result.value.hoursLeft, result.value.priority);
  return { status: "ACCEPTED", code: "OK", urgency, message: "Task added.", value: result.value };
}
