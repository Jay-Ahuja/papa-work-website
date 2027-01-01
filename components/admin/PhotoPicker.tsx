"use client";

import { useEffect, useRef, useState } from "react";
import { searchPhotosAction } from "@/app/admin/actions";
import type { Photo } from "@/lib/admin/products";
import { attempt } from "./attempt";
import { inputClass, plainButton, plural } from "./ui";

/** Lets a product reuse a photo that another product already has. */
export function PhotoPicker({ onPick }: { onPick: (url: string) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [found, setFound] = useState<{ photos: Photo[] } | { error: string }>();

  useEffect(() => {
    if (!open) return;
    let current = true;
    const timer = setTimeout(
      () =>
        attempt(() => searchPhotosAction(search)).then((result) => {
          if (current) setFound(result);
        }),
      250,
    );
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [open, search]);

  return (
    <>
      <button
        type="button"
        className={plainButton}
        onClick={() => {
          setOpen(true);
          dialog.current?.showModal();
        }}
      >
        Reuse a photo
      </button>
      <dialog
        ref={dialog}
        aria-label="Reuse a photo"
        onClose={() => setOpen(false)}
        className="m-auto h-[min(720px,calc(100vh-2rem))] w-[min(860px,calc(100vw-2rem))] border-none bg-white p-6 font-body backdrop:bg-black-60 max-md:p-4"
      >
        <div className="mb-4 flex items-center gap-2">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={(event) => event.key === "Enter" && event.preventDefault()}
            aria-label="Search photos by product name or SKU"
            placeholder="Search by product name or SKU"
            className={inputClass}
          />
          <button type="button" className={plainButton} onClick={() => dialog.current?.close()}>
            Cancel
          </button>
        </div>
        {found === undefined && <p>Loading photos…</p>}
        {found && "error" in found && <p role="alert">{found.error}</p>}
        {found && "photos" in found && found.photos.length === 0 && <p>No photos match that search.</p>}
        {found && "photos" in found && (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-3">
            {found.photos.map((photo) => (
              <button
                key={photo.url}
                type="button"
                onClick={() => {
                  onPick(photo.url);
                  dialog.current?.close();
                }}
                className="cursor-pointer border border-line bg-white p-0 text-left font-body hover:border-brand"
              >
                <img src={photo.url} alt="" loading="lazy" className="block aspect-4/3 w-full bg-mist object-cover" />
                <span className="block px-2 py-1.5 text-[0.8rem] leading-snug text-ink">
                  {photo.name}
                  <span className="block text-slate">{plural(photo.count, "product")}</span>
                </span>
              </button>
            ))}
          </div>
        )}
      </dialog>
    </>
  );
}
