import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { festivalDateRange } from "@/components/brand";
import { LoginScreen } from "@/components/login-screen";
import { getCurrentUser, HOME_PATH } from "@/lib/auth/current-user";
import { getDemoAccount } from "@/lib/auth/demo-account";
import { FESTIVAL } from "@/lib/festival";
import { loginCashier } from "@/server/auth-actions";

export const metadata: Metadata = { title: "Cashier sign in" };

export default async function CashierLoginPage() {
  if (await getCurrentUser("cashier")) redirect(HOME_PATH.cashier);

  return (
    <LoginScreen
      portal="cashier"
      action={loginCashier}
      festivalName={`${FESTIVAL.name} ${FESTIVAL.edition}`}
      dateRange={festivalDateRange()}
      demoAccount={getDemoAccount("cashier")}
    />
  );
}
