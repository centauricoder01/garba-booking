/** Every price rule from the assignment brief, checked as the cashier would see it. */
import { expect, test } from "vitest";
import { quoteBooking } from "@/lib/pricing/engine";
import { FESTIVAL } from "@/lib/festival";
const D = FESTIVAL.days;
const p = (age: number, n: number) => ({ age, days: D.slice(0, n) });
const total = (people: { age: number; days: readonly string[] }[], sticks = 0) =>
  quoteBooking({ festivalDays: D, attendees: people, dandiyaPairs: sticks }).totalCents / 100;
const cases: [string, number, number][] = [
  ["adult 1 day", total([p(30, 1)]), 15],
  ["age 12 = adult", total([p(12, 1)]), 15],
  ["age 11 = child", total([p(11, 1)]), 8],
  ["age 5 = child", total([p(5, 1)]), 8],
  ["age 4 = free", total([p(4, 1)]), 0],
  ["age 0 = free", total([p(0, 5)]), 0],
  ["adult 3 days (day passes)", total([p(30, 3)]), 45],
  ["adult 4 days (all-days ties 60)", total([p(30, 4)]), 60],
  ["adult 5 days -> all-days", total([p(30, 5)]), 60],
  ["child 3 days", total([p(8, 3)]), 24],
  ["child 4 days -> all-days 30 < 32", total([p(8, 4)]), 30],
  ["family 2A+2C one day", total([p(40, 1), p(38, 1), p(9, 1), p(6, 1)]), 40],
  ["2A+2C + toddler one day", total([p(40, 1), p(38, 1), p(9, 1), p(6, 1), p(2, 1)]), 40],
  ["2A+1C one day (no family)", total([p(40, 1), p(38, 1), p(9, 1)]), 38],
  ["3A+3C one day", total([p(40, 1), p(38, 1), p(20, 1), p(9, 1), p(6, 1), p(7, 1)]), 63],
  ["2A+2C four days -> 4 family", total([p(40, 4), p(38, 4), p(9, 4), p(6, 4)]), 160],
  ["2A+2C five days -> all-days", total([p(40, 5), p(38, 5), p(9, 5), p(6, 5)]), 180],
  ["teens 12-17 count as adults in family", total([p(40, 1), p(15, 1), p(9, 1), p(6, 1)]), 40],
  ["sticks only priced at $5", total([p(30, 1)], 3), 30],
  ["family on different days", total([p(40, 1), p(38, 1), p(9, 1), { age: 6, days: [D[1]] }]), 46],
];
test.each(cases)("%s", (_name, got, want) => expect(got).toBe(want));
