/**
 * The booking form's state and every change a cashier can make to it.
 * Kept as a plain reducer so "they changed their mind" is always one small,
 * predictable update, and the total is simply re-derived from the result.
 */
import { NO_PAYER, type BookingInput } from "@/lib/booking/schema";
import { AGE_RULES } from "@/lib/pricing/prices";

export type AttendeeDraft = {
  id: string;
  name: string;
  /** Kept as typed text so the field can be empty while editing. */
  age: string;
  days: string[];
};

export type PayerContact = { phone: string; email: string };

export type BookingDraft = {
  attendees: AttendeeDraft[];
  /** The person paying. Only counts while that person is 18 or older (see payerOf). */
  payerId: string | null;
  payerContact: PayerContact;
  dandiyaPairs: number;
};

export type BookingAction =
  | { type: "attendee/add" }
  | { type: "attendee/update"; id: string; field: "name" | "age"; value: string }
  | { type: "attendee/toggleDay"; id: string; day: string }
  | { type: "attendee/setDays"; id: string; days: string[] }
  | { type: "attendee/remove"; id: string }
  | { type: "payer/choose"; id: string }
  | { type: "payer/contact"; field: keyof PayerContact; value: string }
  | { type: "dandiya/set"; value: number };

let lastId = 0;
const newAttendeeId = () => `person-${++lastId}`;

/** The form starts with one empty person, ready to fill in. */
export function createInitialDraft(): BookingDraft {
  return {
    // A fixed id, so the server-rendered and browser-rendered forms match.
    attendees: [{ id: "person-0", name: "", age: "", days: [] }],
    payerId: null,
    payerContact: { phone: "", email: "" },
    dandiyaPairs: 0,
  };
}

export function bookingReducer(state: BookingDraft, action: BookingAction): BookingDraft {
  switch (action.type) {
    case "attendee/add": {
      // Most groups come together, so a new person starts with the previous person's days.
      const previous = state.attendees.at(-1);
      const person: AttendeeDraft = { id: newAttendeeId(), name: "", age: "", days: previous ? [...previous.days] : [] };
      return { ...state, attendees: [...state.attendees, person] };
    }

    case "attendee/update":
      return updateAttendee(state, action.id, (person) => ({ ...person, [action.field]: action.value }));

    case "attendee/toggleDay":
      return updateAttendee(state, action.id, (person) => ({
        ...person,
        days: person.days.includes(action.day)
          ? person.days.filter((day) => day !== action.day)
          : [...person.days, action.day],
      }));

    case "attendee/setDays":
      return updateAttendee(state, action.id, (person) => ({ ...person, days: [...action.days] }));

    case "attendee/remove":
      return {
        ...state,
        attendees: state.attendees.filter((person) => person.id !== action.id),
        payerId: state.payerId === action.id ? null : state.payerId,
      };

    case "payer/choose":
      return { ...state, payerId: action.id };

    case "payer/contact":
      return { ...state, payerContact: { ...state.payerContact, [action.field]: action.value } };

    case "dandiya/set":
      return { ...state, dandiyaPairs: Math.max(0, Math.floor(action.value)) };
  }
}

function updateAttendee(state: BookingDraft, id: string, change: (person: AttendeeDraft) => AttendeeDraft): BookingDraft {
  return { ...state, attendees: state.attendees.map((person) => (person.id === id ? change(person) : person)) };
}

/** "34" -> 34; anything that is not a whole age in range -> null. */
export function parseAge(text: string): number | null {
  if (!/^\d{1,3}$/.test(text.trim())) return null;
  const age = Number(text);
  return age <= AGE_RULES.max ? age : null;
}

export function canPay(person: AttendeeDraft): boolean {
  const age = parseAge(person.age);
  return age !== null && age >= AGE_RULES.payerFrom;
}

/**
 * The current payer. If the chosen person's age is changed to under 18,
 * they quietly stop being the payer, so the cashier picks someone else.
 */
export function payerOf(draft: BookingDraft): AttendeeDraft | null {
  const person = draft.attendees.find((p) => p.id === draft.payerId);
  return person && canPay(person) ? person : null;
}

/**
 * Turns the form into what the server expects. Empty or invalid ages become
 * NaN so the shared schema reports them as "Enter an age".
 */
export function toBookingInput(draft: BookingDraft, festivalDays: readonly string[]): BookingInput {
  const payer = payerOf(draft);
  return {
    attendees: draft.attendees.map((person) => ({
      name: person.name,
      age: person.age.trim() === "" ? Number.NaN : Number(person.age),
      // Always send days in festival order.
      days: festivalDays.filter((day) => person.days.includes(day)) as BookingInput["attendees"][number]["days"],
    })),
    payer: {
      index: payer ? draft.attendees.indexOf(payer) : NO_PAYER,
      phone: draft.payerContact.phone,
      email: draft.payerContact.email.trim(),
    },
    dandiyaPairs: draft.dandiyaPairs,
  };
}
