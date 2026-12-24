"use client";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { SITE } from "@/lib/seo";

/** Opens the phone's share menu, or copies the link where there is none. */
export function ShareButton({ label = "Share", className = "btn btn-quiet" }: { label?: string; className?: string }) {
  const path = usePathname();
  const [note, setNote] = useState("");
  async function share() {
    const url = SITE + path;
    try {
      if (navigator.share) await navigator.share({ title: document.title, url });
      else {
        await navigator.clipboard.writeText(url);
        setNote("Link copied");
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) setNote("Copy the address from the top of your browser");
    }
  }
  return (
    <>
      <button type="button" className={className} onClick={share}>{note === "Link copied" ? note : label}</button>
      <span role="status" className={note && note !== "Link copied" ? "text-sm" : "sr-only"}>{note}</span>
    </>
  );
}
