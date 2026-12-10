export type Slot = "morning" | "afternoon" | "evening";
export type CareArea = "skin" | "hair";
export type CareWhen = "am" | "pm" | "weekly";

/** 0 = Sunday … 6 = Saturday. An empty list means every day. */
export type Weekdays = number[];

export interface RoutineItem {
  id: string;
  title: string;
  slot: Slot;
  time?: string; // "07:30"
  days: Weekdays;
}

export interface CareItem {
  id: string;
  title: string;
  area: CareArea;
  when: CareWhen;
  days: Weekdays;
  product?: string;
}

export type ProductStatus = "have" | "low" | "buy";

export interface Product {
  id: string;
  name: string;
  area: CareArea;
  status: ProductStatus;
  note?: string;
}

export interface GroceryItem {
  id: string;
  name: string;
  qty?: string;
  aisle: string;
  done: boolean;
  addedAt: number;
}

export type MealSlot = "breakfast" | "lunch" | "dinner";
export type DayMeals = Partial<Record<MealSlot, string>>;

export type TxnKind = "expense" | "income";

export interface Txn {
  id: string;
  kind: TxnKind;
  amount: number;
  category: string;
  note?: string;
  date: string; // YYYY-MM-DD
  billId?: string;
}

export interface Bill {
  id: string;
  name: string;
  amount: number;
  dueDay: number; // 1–31
  category: string;
}

export interface Note {
  id: string;
  title: string;
  body: string;
  pinned: boolean;
  updatedAt: number;
}

export type Priority = "high" | "medium" | "low" | "none";

export interface Task {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  time?: string;
  priority: Priority;
  done: boolean;
  note?: string;
}

export interface CalEvent {
  id: string;
  title: string;
  date: string;
  time?: string;
  place?: string;
  note?: string;
}

export interface Workout {
  id: string;
  date: string;
  activity: string;
  time?: string;
  minutes: number;
  done: boolean;
  note?: string;
}

export interface Habit {
  id: string;
  title: string;
  days: Weekdays;
}

export interface Supplement {
  id: string;
  title: string;
  note?: string;
}

export interface Reminder {
  id: string;
  title: string;
  createdAt: number;
}

export type Mood = 1 | 2 | 3 | 4 | 5;

export interface DailyLog {
  water?: number;
  mood?: Mood;
  energy?: number; // 1–5
}

export type Theme = "system" | "light" | "dark";

export interface Settings {
  name: string;
  currency: string;
  monthlyBudget: number;
  theme: Theme;
  onboarded: boolean;
  waterGoal: number;
  workoutGoal: number;
}

export interface PlannerState {
  version: 1;
  settings: Settings;
  routine: RoutineItem[];
  care: CareItem[];
  careDayLabels: Record<number, string>;
  products: Product[];
  groceries: GroceryItem[];
  staples: string[];
  meals: Record<string, DayMeals>;
  txns: Txn[];
  bills: Bill[];
  notes: Note[];
  tasks: Task[];
  events: CalEvent[];
  workouts: Workout[];
  habits: Habit[];
  supplements: Supplement[];
  reminders: Reminder[];
  daily: Record<string, DailyLog>;
  /** Ticked routine, care, habit and supplement ids, per day. */
  done: Record<string, string[]>;
  intentions: Record<string, string>;
}
