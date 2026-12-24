import type { Metadata } from "next";
import { Finder } from "@/components/Finder";
import { opportunities } from "@/lib/data";

export const metadata: Metadata = { title: "Scholarships for international students", description: "Search scholarships for bachelor's, master's and PhD study abroad by nationality, country, level and funding. Each links to its official page." };

export default function FindPage() {
  return (
    <Finder opportunities={opportunities} />
  );
}
