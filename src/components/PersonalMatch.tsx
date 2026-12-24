"use client";
import { matchPassport } from "@/lib/match";
import { placeName } from "@/lib/places";
import type { Opportunity } from "@/lib/schema";
import { usePrefs } from "@/lib/store";
import { MatchNote } from "./OpportunityCard";
import { PlacePicker } from "./PlacePicker";

export function PersonalMatch({ o }: { o: Opportunity }) {
  const { prefs: { passport }, update } = usePrefs();
  return (
    <div className="grid gap-3">
      <PlacePicker label="Your nationality" placeholder="Type a country" value={passport ? [passport] : []} onChange={([c]) => update({ passport: c ?? null })} />
      <div aria-live="polite">{passport && <MatchNote match={matchPassport(o, passport, placeName(passport))} />}</div>
    </div>
  );
}
