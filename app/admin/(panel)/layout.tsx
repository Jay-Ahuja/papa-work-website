import type { ReactNode } from "react";
import { AdminNav } from "@/components/admin/AdminNav";
import { Logo } from "@/components/Logo";
import { requireAdmin } from "@/lib/admin/auth";
import { logOutAction } from "../actions";

const barLink =
  "cursor-pointer border-none bg-transparent py-3 font-body text-[0.9rem] font-semibold text-white-85 no-underline hover:text-white";

export default async function PanelLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  return (
    <div className="min-h-screen bg-paper font-body">
      <header className="bg-ink">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-x-6 px-8 max-md:px-4">
          <a href="/admin" className="flex items-center gap-3 py-2 no-underline">
            <Logo size={40} />
            <span className="font-display text-[1.4rem] leading-none text-white">INVENTORY</span>
          </a>
          <AdminNav />
          <div className="ml-auto flex items-center gap-5">
            <a href="/shop" target="_blank" className={barLink}>
              View shop
            </a>
            <form action={logOutAction}>
              <button type="submit" className={barLink}>
                Log out
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-[1200px] p-8 max-md:p-4">{children}</main>
    </div>
  );
}
