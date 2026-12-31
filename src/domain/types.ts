export type Cycle = 'weekly' | 'monthly' | 'quarterly' | 'semiannual' | 'yearly' | 'lifetime';
export type Status = 'active' | 'paused' | 'cancelled' | 'trial';

export interface Charge {
  date: string; // YYYY-MM-DD
  amountCents: number;
}

/** The repeating Google Calendar event that carries this plan's reminders. */
export interface CalendarLink {
  eventId: string;
  /** First date of the event series. */
  start: string;
  /** What the event was built from, so we can tell when it is out of date. */
  key: string;
}

export interface Subscription {
  id: string;
  name: string;
  category: string;
  /** What is billed each cycle. Money is kept in whole cents so totals never drift. */
  priceCents: number;
  cycle: Cycle;
  /** NO_RENEWAL for lifetime plans. */
  nextRenewal: string;
  /** Day of month the plan bills on, remembered so a Jan 31 plan returns to the 31st after February. */
  billingDay: number;
  status: Status;
  reminderOn: boolean;
  reminderDays: number;
  notes: string;
  history: Charge[]; // oldest first
  /** Last 4 digits of the card it is billed to. Never more than that. */
  card?: string;
  /** Email address the plan is signed up with. */
  account?: string;
  /** Link to the account page, when it differs from the known one for this service. */
  site?: string;
  /** Set while a free trial is paused or cancelled, so undoing it brings the trial back. */
  trialEnds?: string;
  calendar?: CalendarLink;
}

/** What the add/edit form holds: raw strings, validated before they become a Subscription. */
export interface Draft {
  name: string;
  price: string;
  cycle: Cycle;
  category: string;
  nextRenewal: string;
  reminderDays: number;
  notes: string;
  card?: string;
  account?: string;
  site?: string;
  trial: boolean;
}

export type DraftErrors = Partial<Record<keyof Draft, string>>;
