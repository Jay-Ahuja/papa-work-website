"use client";

import { Banner, plainButton } from "@/components/admin/ui";

export default function AdminError() {
  return (
    <main className="mx-auto max-w-[640px] p-8">
      <Banner tone="error">Something went wrong, and the last change may not have been saved.</Banner>
      <a href="/admin" className={plainButton}>
        Back to products
      </a>
    </main>
  );
}
