"use client";

import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/admin", label: "Products", owns: "/admin/products" },
  { href: "/admin/categories", label: "Categories" },
  { href: "/admin/deleted", label: "Deleted" },
  { href: "/admin/backups", label: "Backups" },
];

// Plain links: a full page load lets an unsaved product form warn first.
export function AdminNav() {
  const path = usePathname();
  return (
    <nav aria-label="Admin" className="flex gap-1 overflow-x-auto max-md:order-last max-md:w-full">
      {LINKS.map(({ href, label, owns }) => {
        const active = path === href || (owns !== undefined && path.startsWith(owns));
        return (
          <a
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`border-b-3 px-3 py-3 text-[0.95rem] font-semibold whitespace-nowrap no-underline ${active ? "border-accent text-white" : "border-transparent text-white-75 hover:text-white"}`}
          >
            {label}
          </a>
        );
      })}
    </nav>
  );
}
