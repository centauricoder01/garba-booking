import { describe, expect, it } from "vitest";
import { familyPassesFor, quoteBooking, type PricingAttendee } from "./engine";
import { ageGroupFor, PRICES } from "./prices";

const DAYS = ["2027-10-08", "2027-10-09", "2027-10-10", "2027-10-11", "2027-10-12"];
const [D1, D2, D3, D4] = DAYS;

const adult = (days: string[], age = 30): PricingAttendee => ({ age, days });
const child = (days: string[], age = 8): PricingAttendee => ({ age, days });
const infant = (days: string[]): PricingAttendee => ({ age: 2, days });

function total(attendees: PricingAttendee[], dandiyaPairs = 0) {
  return quoteBooking({ festivalDays: DAYS, attendees, dandiyaPairs }).totalCents;
}

describe("age groups", () => {
  it.each([
    [0, "infant"],
    [4, "infant"],
    [5, "child"],
    [11, "child"],
    [12, "adult"],
    [17, "adult"],
    [80, "adult"],
  ])("age %i is %s", (age, group) => {
    expect(ageGroupFor(age)).toBe(group);
  });
});

describe("single tickets", () => {
  it("charges $15 for one adult on one day", () => {
    expect(total([adult([D1])])).toBe(1500);
  });

  it("charges $8 for one child on one day", () => {
    expect(total([child([D1])])).toBe(800);
  });

  it("charges nothing for a child under 5", () => {
    expect(total([infant([D1, D2])])).toBe(0);
  });

  it("charges $5 per pair of dandiya sticks", () => {
    expect(total([adult([D1])], 3)).toBe(1500 + 3 * PRICES.dandiyaPair);
  });

  it("charges nothing for an empty booking", () => {
    expect(total([])).toBe(0);
  });
});

describe("all-days passes", () => {
  it("keeps day passes for an adult coming 3 days ($45 < $60)", () => {
    expect(total([adult([D1, D2, D3])])).toBe(4500);
  });

  it("switches an adult coming 4 days to all-days ($60 = $60, more freedom)", () => {
    const quote = quoteBooking({ festivalDays: DAYS, attendees: [adult([D1, D2, D3, D4])], dandiyaPairs: 0 });
    expect(quote.totalCents).toBe(6000);
    expect(quote.lines).toEqual([{ kind: "all_days_adult", day: null, quantity: 1, unitCents: 6000, totalCents: 6000 }]);
  });

  it("switches a child coming 4 days to all-days ($30 < $32)", () => {
    expect(total([child([D1, D2, D3, D4])])).toBe(3000);
  });

  it("lets an all-days holder in on every festival day", () => {
    const quote = quoteBooking({ festivalDays: DAYS, attendees: [adult(DAYS)], dandiyaPairs: 0 });
    expect(quote.admissions.map((a) => a.day)).toEqual(DAYS);
    expect(quote.admissions.every((a) => a.pass === "all_days")).toBe(true);
  });
});

describe("family pass", () => {
  it("covers 2 adults + 2 children on one day for $40 instead of $46", () => {
    const quote = quoteBooking({
      festivalDays: DAYS,
      attendees: [adult([D1]), adult([D1]), child([D1]), child([D1])],
      dandiyaPairs: 0,
    });
    expect(quote.totalCents).toBe(4000);
    expect(quote.savingsCents).toBe(600);
    expect(quote.admissions.every((a) => a.pass === "family")).toBe(true);
  });

  it("adds a child day pass for a third child", () => {
    expect(total([adult([D1]), adult([D1]), child([D1]), child([D1]), child([D1])])).toBe(4000 + 800);
  });

  it("adds an adult day pass for a third adult", () => {
    expect(total([adult([D1]), adult([D1]), adult([D1]), child([D1]), child([D1])])).toBe(4000 + 1500);
  });

  it("does not count under-5s as children for the family pass", () => {
    // 2 adults + 1 child + 1 baby: $15 + $15 + $8 = $38, cheaper than a $40 family pass anyway.
    expect(total([adult([D1]), adult([D1]), child([D1]), infant([D1])])).toBe(3800);
  });

  it("counts 12 to 17 year olds as adults", () => {
    expect(total([adult([D1]), adult([D1], 13), child([D1]), child([D1])])).toBe(4000);
  });

  it("only applies on days all four are there", () => {
    // Day 1: whole family ($40). Day 2: only the two adults ($30).
    expect(total([adult([D1, D2]), adult([D1, D2]), child([D1]), child([D1])])).toBe(7000);
  });

  it("uses one family pass per day for 3 days ($120 < $138)", () => {
    const days = [D1, D2, D3];
    expect(total([adult(days), adult(days), child(days), child(days)])).toBe(12000);
  });

  it("prefers family passes over all-days passes for 4 days ($160 < $180)", () => {
    const days = [D1, D2, D3, D4];
    expect(total([adult(days), adult(days), child(days), child(days)])).toBe(16000);
  });

  it("prefers all-days passes for the whole festival ($180 < $200)", () => {
    expect(total([adult(DAYS), adult(DAYS), child(DAYS), child(DAYS)])).toBe(18000);
  });

  it("mixes passes: adults all-days, kids on one day", () => {
    // Adults every day ($60 each), kids only day 1 ($8 each) = $136.
    // A family pass on day 1 would leave the adults paying 4 more days each: $160.
    expect(total([adult(DAYS), adult(DAYS), child([D1]), child([D1])])).toBe(13600);
  });

  it("returns 2 family passes for 4 adults and 5 children", () => {
    expect(familyPassesFor(4, 5)).toBe(2);
  });
});

describe("changing their mind", () => {
  it("gives the same total whatever order people were added in", () => {
    const group = [adult([D1, D2]), child([D1]), adult([D1]), child([D1, D2, D3, D4]), infant([D2]), adult(DAYS, 15)];
    const reversed = [...group].reverse();
    expect(total(reversed, 2)).toBe(total(group, 2));
  });

  it("ignores duplicate and unknown days", () => {
    expect(total([adult([D1, D1, "2030-01-01"])])).toBe(1500);
  });

  it("charges for nobody who has no days picked yet", () => {
    expect(total([adult([]), child([])])).toBe(0);
  });
});

describe("never beaten by brute force", () => {
  /** Tries every possible set of all-days holders, the slow but obvious way. */
  function bruteForceTotal(attendees: PricingAttendee[]): number {
    const ticketed = attendees.filter((a) => ageGroupFor(a.age) !== "infant" && a.days.length > 0);
    let best = Infinity;
    for (let mask = 0; mask < 1 << ticketed.length; mask++) {
      let cost = 0;
      const onDayCover = ticketed.filter((person, i) => {
        const hasAllDays = Boolean(mask & (1 << i));
        if (hasAllDays) cost += ageGroupFor(person.age) === "adult" ? PRICES.allDaysAdult : PRICES.allDaysChild;
        return !hasAllDays;
      });
      for (const day of DAYS) {
        const present = onDayCover.filter((p) => p.days.includes(day));
        const adults = present.filter((p) => ageGroupFor(p.age) === "adult").length;
        const children = present.length - adults;
        const families = familyPassesFor(adults, children);
        cost +=
          families * PRICES.familyPass +
          (adults - 2 * families) * PRICES.dayPassAdult +
          (children - 2 * families) * PRICES.dayPassChild;
      }
      best = Math.min(best, cost);
    }
    return best;
  }

  // Small deterministic random generator so failures can be reproduced.
  function seededRandom(seed: number) {
    return () => {
      seed = (seed * 1664525 + 1013904223) % 2 ** 32;
      return seed / 2 ** 32;
    };
  }

  it("matches an exhaustive search on 500 random groups", () => {
    const random = seededRandom(42);
    for (let run = 0; run < 500; run++) {
      const size = 1 + Math.floor(random() * 8);
      const attendees = Array.from({ length: size }, () => ({
        age: Math.floor(random() * 60),
        days: DAYS.filter(() => random() < 0.6),
      }));
      expect(total(attendees)).toBe(bruteForceTotal(attendees));
    }
  });

  it("prices a full 20-person group quickly", () => {
    const random = seededRandom(7);
    const attendees = Array.from({ length: 20 }, (_, i) => ({
      age: i % 2 ? 30 : 8,
      days: DAYS.filter(() => random() < 0.85),
    }));
    const started = performance.now();
    total(attendees);
    expect(performance.now() - started).toBeLessThan(500);
  });
});
