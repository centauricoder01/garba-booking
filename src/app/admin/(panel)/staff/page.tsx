import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/page-header";
import { ActiveToggle, CreateStaffForm, ResetPasswordForm } from "@/components/admin/staff-forms";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { requireUser } from "@/lib/auth/current-user";
import { cn } from "@/lib/cn";
import { pluralize } from "@/lib/format";
import { listStaff } from "@/server/queries";

export const metadata: Metadata = { title: "Staff" };

export default async function StaffPage() {
  const admin = await requireUser("admin");
  const staff = await listStaff();

  return (
    <>
      <PageHeader title="Staff" description="Who can sign in to the counter and to this admin panel." />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px] xl:items-start">
        <Card className="overflow-hidden">
          <CardHeader title="Accounts" description="Deactivated accounts are signed out straight away." className="pb-4" />
          <ul className="divide-y divide-stone-100 border-t border-stone-100">
            {staff.map((member) => (
              <li
                key={member.id}
                className={cn(
                  "flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:gap-4 sm:px-6",
                  !member.isActive && "bg-stone-50",
                )}
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span
                    className={cn(
                      "flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-bold",
                      member.role === "admin" ? "bg-stone-900 text-white" : "bg-brand-100 text-brand-800",
                    )}
                  >
                    {member.name.charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold">
                      {member.name}
                      <Badge tone={member.role === "admin" ? "neutral" : "brand"}>
                        {member.role === "admin" ? "Admin" : "Cashier"}
                      </Badge>
                      {!member.isActive && <Badge tone="red">Deactivated</Badge>}
                    </p>
                    <p className="truncate text-sm text-stone-500">{member.email}</p>
                    {member.role === "cashier" && (
                      <p className="text-xs text-stone-400">{pluralize(member.bookingsTaken, "paid booking")}</p>
                    )}
                  </div>
                </div>
                {/* On phones the actions get a row of their own. */}
                <div className="flex flex-wrap items-center gap-2 sm:shrink-0 sm:justify-end">
                  <ResetPasswordForm userId={member.id} name={member.name} />
                  <ActiveToggle userId={member.id} isActive={member.isActive} isSelf={member.id === admin.id} />
                </div>
              </li>
            ))}
          </ul>
        </Card>

        <CreateStaffForm />
      </div>
    </>
  );
}
