import type { PlannerState } from "./types";

export const AISLES = [
  "Fruit & veg",
  "Dairy & eggs",
  "Bakery",
  "Pantry",
  "Frozen",
  "Household",
  "Personal care",
  "Other",
];

export const EXPENSE_CATEGORIES = [
  "Groceries",
  "Eating out",
  "Beauty & care",
  "Home",
  "Bills",
  "Transport",
  "Health",
  "Shopping",
  "Gifts",
  "Other",
];

export const WORKOUT_TYPES = ["Walk", "Yoga", "Gym", "Run", "Pilates", "Cycling", "Swim", "Dance", "Stretching"];

export const MOODS = [
  { value: 1, label: "Rough" },
  { value: 2, label: "Low" },
  { value: 3, label: "Okay" },
  { value: 4, label: "Good" },
  { value: 5, label: "Great" },
] as const;

export const INCOME_CATEGORIES = ["Salary", "Freelance", "Gift", "Other income"];

export const CURRENCIES = [
  { code: "INR", label: "Indian rupee (₹)" },
  { code: "USD", label: "US dollar ($)" },
  { code: "EUR", label: "Euro (€)" },
  { code: "GBP", label: "British pound (£)" },
  { code: "AED", label: "UAE dirham (AED)" },
  { code: "CAD", label: "Canadian dollar (CA$)" },
  { code: "AUD", label: "Australian dollar (A$)" },
  { code: "SGD", label: "Singapore dollar (S$)" },
];

let counter = 0;
export function uid(): string {
  counter = (counter + 1) % 1000;
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7) + counter.toString(36);
}

/** A gentle starting point the client can edit or delete. */
export function initialState(now = 0): PlannerState {
  return {
    version: 1,
    settings: {
      name: "",
      currency: "INR",
      monthlyBudget: 30000,
      theme: "system",
      onboarded: false,
      waterGoal: 8,
      workoutGoal: 4,
    },
    routine: [
      { id: "r-wake", title: "Wake up, open the curtains", slot: "morning", time: "07:00", days: [] },
      { id: "r-water", title: "A glass of warm water", slot: "morning", time: "07:10", days: [] },
      { id: "r-stretch", title: "10 minutes of stretching", slot: "morning", time: "07:20", days: [] },
      { id: "r-breakfast", title: "Breakfast", slot: "morning", time: "08:00", days: [] },
      { id: "r-focus", title: "Focused work block", slot: "afternoon", time: "10:00", days: [1, 2, 3, 4, 5] },
      { id: "r-lunch", title: "Lunch away from the screen", slot: "afternoon", time: "13:00", days: [] },
      { id: "r-walk", title: "A short walk outside", slot: "afternoon", time: "17:00", days: [] },
      { id: "r-tidy", title: "Ten-minute tidy", slot: "evening", time: "20:00", days: [] },
      { id: "r-read", title: "Read before bed", slot: "evening", time: "22:00", days: [] },
      { id: "r-screens", title: "Screens off", slot: "evening", time: "22:30", days: [] },
    ],
    care: [
      { id: "c-cleanse-am", title: "Gentle cleanser", area: "skin", when: "am", days: [] },
      { id: "c-serum-am", title: "Vitamin C serum", area: "skin", when: "am", days: [] },
      { id: "c-moist-am", title: "Moisturiser", area: "skin", when: "am", days: [] },
      { id: "c-spf", title: "Sunscreen SPF 50", area: "skin", when: "am", days: [] },
      { id: "c-cleanse-pm", title: "Double cleanse", area: "skin", when: "pm", days: [] },
      { id: "c-treat-pm", title: "Night serum", area: "skin", when: "pm", days: [] },
      { id: "c-moist-pm", title: "Night cream", area: "skin", when: "pm", days: [] },
      { id: "c-mask", title: "Clay face mask", area: "skin", when: "weekly", days: [0] },
      { id: "c-exfoliate", title: "Exfoliate", area: "skin", when: "weekly", days: [3] },
      { id: "c-brush", title: "Brush and detangle", area: "hair", when: "am", days: [] },
      { id: "c-scalp", title: "Scalp massage", area: "hair", when: "pm", days: [] },
      { id: "c-oil", title: "Hair oiling", area: "hair", when: "weekly", days: [2, 5] },
      { id: "c-wash", title: "Wash day: shampoo and conditioner", area: "hair", when: "weekly", days: [3, 6] },
      { id: "c-hairmask", title: "Deep-conditioning mask", area: "hair", when: "weekly", days: [0] },
    ],
    careDayLabels: { 0: "Mask day", 2: "Oil night", 3: "Wash day", 5: "Oil night", 6: "Wash day" },
    products: [
      { id: "p-1", name: "Gentle cleanser", area: "skin", status: "have" },
      { id: "p-2", name: "Vitamin C serum", area: "skin", status: "low" },
      { id: "p-3", name: "Sunscreen SPF 50", area: "skin", status: "have" },
      { id: "p-4", name: "Night cream", area: "skin", status: "have" },
      { id: "p-5", name: "Rosemary hair oil", area: "hair", status: "buy" },
      { id: "p-6", name: "Mild shampoo", area: "hair", status: "have" },
    ],
    meals: {},
    bills: [
      { id: "b-rent", name: "Rent", amount: 15000, dueDay: 1, category: "Home" },
      { id: "b-power", name: "Electricity", amount: 2000, dueDay: 10, category: "Bills" },
      { id: "b-phone", name: "Phone and internet", amount: 999, dueDay: 15, category: "Bills" },
    ],
    tasks: [],
    events: [],
    workouts: [],
    habits: [
      { id: "h-up", title: "Up by 7:00", days: [] },
      { id: "h-sun", title: "20 minutes of daylight", days: [] },
      { id: "h-phone", title: "Phone away by 22:00", days: [] },
      { id: "h-bed", title: "In bed by 23:00", days: [] },
    ],
    supplements: [
      { id: "s-d", title: "Vitamin D" },
      { id: "s-mag", title: "Magnesium", note: "Evening" },
      { id: "s-omega", title: "Omega-3" },
    ],
    reminders: [],
    daily: {},
    groceries: [
      { id: "g-1", name: "Spinach", qty: "1 bunch", aisle: "Fruit & veg", done: false, addedAt: 1 },
      { id: "g-2", name: "Bananas", qty: "6", aisle: "Fruit & veg", done: false, addedAt: 2 },
      { id: "g-3", name: "Curd", qty: "500 g", aisle: "Dairy & eggs", done: false, addedAt: 3 },
      { id: "g-4", name: "Brown bread", aisle: "Bakery", done: false, addedAt: 4 },
      { id: "g-5", name: "Green tea", aisle: "Pantry", done: false, addedAt: 5 },
    ],
    staples: ["Milk", "Eggs", "Rice", "Onions", "Tomatoes", "Lemons", "Oats", "Coffee"],
    txns: [],
    notes: [
      {
        id: "n-welcome",
        title: "How Petal Planner works",
        body:
          "# Welcome\n" +
          "Every circle you tick fills a petal on the Today page: routine, skin and hair, work and workouts.\n\n" +
          "## Where things live\n" +
          "- **Today**: your whole day on one page\n" +
          "- **Routine** and **Skin & hair**: the steps you repeat\n" +
          "- **Work**, **Calendar** and **Fitness**: plans with a date\n" +
          "- **Groceries**, **Money** and **Notes**: your home\n\n" +
          "## Try it\n" +
          "- [ ] Tick a morning step on Today\n" +
          "- [ ] Add your first task in Work\n" +
          "- [ ] Save a backup in Settings",
        pinned: true,
        updatedAt: now,
      },
    ],
    done: {},
    intentions: {},
  };
}
