import type { Metadata } from "next";
import { SavedList } from "@/components/SavedList";
import { opportunities } from "@/lib/data";

export const metadata: Metadata = { title: "Saved", robots: { index: false } };

export default function SavedPage() {
  return <div className="wrap min-h-[60vh] pt-6"><h1 className="text-[clamp(1.9rem,4vw,3rem)]">Your saved opportunities</h1><SavedList opportunities={opportunities} /></div>;
}
