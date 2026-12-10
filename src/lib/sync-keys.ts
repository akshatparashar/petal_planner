import type { PlannerState } from "./types";

/** Every section of the planner that is saved to the account, one database row each. */
export const SYNC_KEYS = [
  "settings",
  "routine",
  "care",
  "careDayLabels",
  "products",
  "groceries",
  "staples",
  "meals",
  "txns",
  "bills",
  "notes",
  "tasks",
  "events",
  "workouts",
  "habits",
  "supplements",
  "reminders",
  "daily",
  "done",
  "intentions",
] as const satisfies readonly (keyof PlannerState)[];

export type SyncKey = (typeof SYNC_KEYS)[number];

export interface SyncEntry {
  value: unknown;
  updatedAt: number;
}
