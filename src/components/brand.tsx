import Image from "next/image";
import { cn } from "@/lib/cn";
import { FESTIVAL } from "@/lib/festival";
import { formatDay } from "@/lib/format";

/** A simple twelve-petal flower, the festival's mark. */
export function FestiveMark({ className }: { className?: string }) {
  const petals = Array.from({ length: 12 }, (_, i) => i * 30);
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      {petals.map((angle) => (
        <ellipse key={angle} cx="50" cy="24" rx="9" ry="20" transform={`rotate(${angle} 50 50)`} fill="currentColor" opacity="0.55" />
      ))}
      <circle cx="50" cy="50" r="15" fill="currentColor" />
      <circle cx="50" cy="50" r="6" fill="white" opacity="0.85" />
    </svg>
  );
}

/** Radha and Krishna dancing Garba: the festive art on the welcome panels. */
export function DancersArt({ className }: { className?: string }) {
  return (
    <Image
      src="/radha-krishna.png"
      alt=""
      width={614}
      height={572}
      priority
      sizes="(min-width: 1024px) 30rem, 18rem"
      className={cn("pointer-events-none drop-shadow-[0_12px_30px_rgba(0,0,0,0.35)] select-none", className)}
    />
  );
}

/** A faint, blurred copy of the dancers fixed behind every page, so text on top stays easy to read. */
export function PageBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 flex items-center justify-center overflow-hidden print:hidden">
      <DancersArt className="h-auto w-[min(44rem,120vw)] max-w-none opacity-[0.12] blur-[3px] drop-shadow-none" />
    </div>
  );
}

export function BrandLogo({ subtitle, className, light }: { subtitle?: string; className?: string; light?: boolean }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <span
        className={cn(
          "flex size-9 items-center justify-center rounded-xl",
          light ? "bg-white/15 text-amber-300" : "bg-brand-700 text-amber-300",
        )}
      >
        <FestiveMark className="size-6" />
      </span>
      <span className="leading-tight">
        <span className={cn("block text-[15px] font-bold", light ? "text-white" : "text-stone-900")}>Garba Bookings</span>
        {subtitle && (
          <span className={cn("block text-xs font-medium", light ? "text-white/70" : "text-stone-500")}>{subtitle}</span>
        )}
      </span>
    </div>
  );
}

export function festivalDateRange(): string {
  const first = FESTIVAL.days[0];
  const last = FESTIVAL.days[FESTIVAL.days.length - 1];
  return `${formatDay(first)} – ${formatDay(last)}`;
}
