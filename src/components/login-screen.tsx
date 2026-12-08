"use client";

import { AlertCircle, ArrowRight } from "lucide-react";
import Link from "next/link";
import { useActionState, useRef } from "react";
import { BrandLogo, DancersArt } from "@/components/brand";
import { DemoAccountCard, type DemoAccount } from "@/components/demo-account-card";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { cn } from "@/lib/cn";
import type { LoginState } from "@/server/auth-actions";

type LoginScreenProps = {
  portal: "cashier" | "admin";
  action: (state: LoginState, formData: FormData) => Promise<LoginState>;
  festivalName: string;
  dateRange: string;
  /** Test-only login details to show under the form; null hides the panel. */
  demoAccount: DemoAccount | null;
};

const COPY = {
  cashier: {
    eyebrow: "Counter",
    title: "Cashier sign in",
    intro: "Sign in to take bookings and payments at the counter.",
    panelTitle: "Book the whole family in under a minute.",
    panelText: "Add who is coming and on which nights. The best price is worked out for you, every time.",
    switchText: "Festival admin?",
    switchHref: "/admin/login",
    switchLabel: "Admin sign in",
  },
  admin: {
    eyebrow: "Admin panel",
    title: "Admin sign in",
    intro: "Bookings, door lists, takings and staff accounts.",
    panelTitle: "Every booking, every night, in one place.",
    panelText: "See who paid for what, check people in at the door, and manage counter staff.",
    switchText: "Working the counter?",
    switchHref: "/login",
    switchLabel: "Cashier sign in",
  },
};

export function LoginScreen({ portal, action, festivalName, dateRange, demoAccount }: LoginScreenProps) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  function fillDemoAccount(account: DemoAccount) {
    if (emailRef.current) emailRef.current.value = account.email;
    if (passwordRef.current) passwordRef.current.value = account.password;
    passwordRef.current?.focus();
  }
  const copy = COPY[portal];
  const isAdmin = portal === "admin";

  return (
    <main className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      {/* Festive panel (desktop) */}
      <section
        className={cn(
          "festive-dots relative hidden overflow-hidden p-12 text-white lg:flex lg:flex-col lg:justify-between",
          isAdmin
            ? "bg-linear-to-br from-stone-900 via-stone-800 to-brand-950"
            : "bg-linear-to-br from-brand-700 via-brand-800 to-brand-950",
        )}
      >
        <BrandLogo light subtitle={festivalName} />
        <DancersArt className="absolute right-6 bottom-6 h-auto w-[min(26rem,42%)]" />
        <div className="relative max-w-md">
          <p className="text-sm font-semibold tracking-widest text-amber-300 uppercase">{dateRange}</p>
          <h1 className="mt-4 text-4xl leading-tight font-bold text-balance">{copy.panelTitle}</h1>
          <p className="mt-4 text-lg text-white/75">{copy.panelText}</p>
        </div>
        <p className="relative text-sm text-white/50">Staff only · Please sign out when your shift ends.</p>
      </section>

      {/* Sign-in form */}
      <section className="flex flex-col px-5 py-8 sm:px-10">
        <BrandLogo subtitle={festivalName} className="lg:hidden" />
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <p className={cn("text-sm font-semibold", isAdmin ? "text-stone-500" : "text-brand-700")}>{copy.eyebrow}</p>
          <h2 className="mt-1 text-3xl font-bold tracking-tight">{copy.title}</h2>
          <p className="mt-2 text-stone-500">{copy.intro}</p>

          <form action={formAction} className="mt-8 space-y-5">
            {state?.error && (
              <div role="alert" className="flex gap-2.5 rounded-xl bg-red-50 p-3.5 text-sm font-medium text-red-700 ring-1 ring-red-200">
                <AlertCircle className="mt-px size-4 shrink-0" />
                {state.error}
              </div>
            )}
            <Field label="Email" htmlFor="email">
              <Input
                ref={emailRef}
                id="email"
                name="email"
                type="email"
                autoComplete="username"
                defaultValue={state?.email}
                required
                autoFocus
              />
            </Field>
            <Field label="Password" htmlFor="password">
              <Input ref={passwordRef} id="password" name="password" type="password" autoComplete="current-password" required />
            </Field>
            <Button type="submit" size="lg" variant={isAdmin ? "dark" : "primary"} loading={pending} className="w-full">
              Sign in
              {!pending && <ArrowRight className="size-4" />}
            </Button>
          </form>

          {demoAccount && (
            <DemoAccountCard account={demoAccount} roleLabel={isAdmin ? "admin" : "cashier"} onUse={fillDemoAccount} />
          )}

          <p className="mt-8 text-center text-sm text-stone-500">
            {copy.switchText}{" "}
            <Link href={copy.switchHref} className="font-semibold text-stone-800 underline-offset-4 hover:underline">
              {copy.switchLabel}
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
