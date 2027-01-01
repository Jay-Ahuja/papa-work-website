"use client";

import Form from "next/form";
import type { Show } from "@/lib/admin/products";
import { inputClass, plainButton } from "./ui";

const SHOW_LABELS: Record<Show, string> = {
  all: "All products",
  "in-stock": "In stock",
  call: "Call for availability",
  sale: "On sale",
  drafts: "Drafts",
  "shared-photo": "Photo shared with others",
  "no-photo": "No photo",
};

export function ProductFilters({
  search,
  categoryId,
  show,
  categories,
}: {
  search: string;
  categoryId?: number;
  show: Show;
  categories: { id: number; name: string }[];
}) {
  return (
    <Form
      // Remounts when the filters are cleared, so the fields follow.
      key={`${search}|${categoryId}|${show}`}
      action="/admin"
      role="search"
      className="mb-4 grid grid-cols-[minmax(0,1fr)_auto_auto_auto] gap-2 max-md:grid-cols-2"
      onChange={(event) => {
        if (event.target instanceof HTMLSelectElement) event.currentTarget.requestSubmit();
      }}
    >
      <input
        type="search"
        name="q"
        defaultValue={search}
        aria-label="Search by name or SKU"
        placeholder="Search by name or SKU"
        className={`${inputClass} max-md:col-span-2`}
      />
      <select name="category" defaultValue={categoryId ?? ""} aria-label="Category" className={inputClass}>
        <option value="">All categories</option>
        {categories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
      <select name="show" defaultValue={show} aria-label="Show" className={inputClass}>
        {Object.entries(SHOW_LABELS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
      <button type="submit" className={`${plainButton} max-md:col-span-2`}>
        Search
      </button>
    </Form>
  );
}
