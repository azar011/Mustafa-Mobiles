import Link from "next/link";
import { Wrench, LogOut } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import type { AccountCustomer } from "./types";

interface ProfileHeaderProps {
  customer: AccountCustomer;
  handleLogout: () => void;
}

export function ProfileHeader({
  customer,
  handleLogout,
}: ProfileHeaderProps) {
  return (
    <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0 break-words">
        <PageHeader title={customer.name || "My account"}>
          <span className="tabular">+91 {customer.phone}</span>
          {customer.email && <span className="block break-all">{customer.email}</span>}
        </PageHeader>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Link href="/book-service" className="btn-primary">
          <Wrench className="w-4 h-4" />
          Book repair
        </Link>
        <button type="button" onClick={handleLogout} className="btn-secondary">
          <LogOut className="w-4 h-4" />
          Sign out
        </button>
      </div>
    </div>
  );
}
