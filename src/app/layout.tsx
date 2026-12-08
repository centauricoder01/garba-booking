import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { PageBackdrop } from "@/components/brand";
import { FESTIVAL } from "@/lib/festival";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: `${FESTIVAL.name} ${FESTIVAL.edition} · Bookings`,
    template: `%s · ${FESTIVAL.name}`,
  },
  description: "Counter bookings and door list for the temple Garba festival.",
  robots: { index: false, follow: false }, // staff-only tool
};

export const viewport: Viewport = {
  themeColor: "#b2174a",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${jakarta.variable} h-full`}>
      <body className="flex min-h-full flex-col font-sans">
        <PageBackdrop />
        {children}
      </body>
    </html>
  );
}
