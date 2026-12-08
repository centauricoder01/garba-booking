import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { festivalDateRange } from "@/components/brand";
import { LoginScreen } from "@/components/login-screen";
import { getCurrentUser, HOME_PATH } from "@/lib/auth/current-user";
import { getDemoAccount } from "@/lib/auth/demo-account";
import { FESTIVAL } from "@/lib/festival";
import { loginAdmin } from "@/server/auth-actions";

export const metadata: Metadata = { title: "Admin sign in" };

export default async function AdminLoginPage() {
  if (await getCurrentUser("admin")) redirect(HOME_PATH.admin);

  return (
    <LoginScreen
      portal="admin"
      action={loginAdmin}
      festivalName={`${FESTIVAL.name} ${FESTIVAL.edition}`}
      dateRange={festivalDateRange()}
      demoAccount={getDemoAccount("admin")}
    />
  );
}
