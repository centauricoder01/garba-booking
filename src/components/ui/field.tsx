import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

const inputBase =
  "block w-full rounded-xl border-0 bg-white px-3.5 text-stone-900 shadow-sm ring-1 ring-stone-300 ring-inset " +
  "placeholder:text-stone-400 focus:ring-2 focus:ring-brand-600 focus:outline-none " +
  "disabled:bg-stone-100 disabled:text-stone-500";

type InputProps = ComponentProps<"input"> & { invalid?: boolean };

export function Input({ className, invalid, ...props }: InputProps) {
  return (
    <input
      aria-invalid={invalid || undefined}
      className={cn(inputBase, "h-11 text-[15px]", invalid && "ring-red-400 focus:ring-red-500", className)}
      {...props}
    />
  );
}

type SelectProps = ComponentProps<"select">;

export function Select({ className, ...props }: SelectProps) {
  return <select className={cn(inputBase, "h-10 pr-8 text-sm", className)} {...props} />;
}

type FieldProps = {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: ReactNode;
  optional?: boolean;
  className?: string;
  children: ReactNode;
};

/** A label, an input and its error message, laid out consistently. */
export function Field({ label, htmlFor, error, hint, optional, className, children }: FieldProps) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={htmlFor} className="flex items-baseline justify-between text-sm font-medium text-stone-700">
        {label}
        {optional && <span className="text-xs font-normal text-stone-400">Optional</span>}
      </label>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} className="text-[13px] font-medium text-red-600">
          {error}
        </p>
      ) : (
        hint && <p className="text-[13px] text-stone-500">{hint}</p>
      )}
    </div>
  );
}
