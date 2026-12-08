import { describe, expect, it } from "vitest";
import { FESTIVAL } from "@/lib/festival";
import { bookingSchema, NO_PAYER } from "./schema";

const day = FESTIVAL.days[0];
const person = (name: string, age: number) => ({ name, age, days: [day] });

function issuesFor(payerIndex: number, people = [person("Asha", 40), person("Kiran", 9)]) {
  const result = bookingSchema.safeParse({
    attendees: people,
    payer: { index: payerIndex, phone: "469 555 0142", email: "" },
    dandiyaPairs: 0,
  });
  return result.success ? [] : result.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`);
}

describe("choosing the payer", () => {
  it("accepts an adult from the group", () => {
    expect(issuesFor(0)).toEqual([]);
  });

  it("asks to choose someone when no payer is picked", () => {
    expect(issuesFor(NO_PAYER)).toEqual([expect.stringContaining("payer.index: Choose who is paying")]);
  });

  it("refuses a payer under 18", () => {
    expect(issuesFor(1)).toEqual([expect.stringContaining("payer.index: The person paying must be 18 or older")]);
  });

  it("refuses a payer index that is not in the group", () => {
    expect(issuesFor(5)).toEqual([expect.stringContaining("payer.index")]);
  });

  it("accepts an 18 year old payer", () => {
    expect(issuesFor(0, [person("Neel", 18)])).toEqual([]);
  });
});
