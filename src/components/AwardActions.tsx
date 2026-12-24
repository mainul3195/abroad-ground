"use client";
import { saveCalendar } from "@/lib/ics";
import { isPast } from "@/lib/match";
import type { Opportunity } from "@/lib/schema";
import { useToday } from "@/lib/store";
import { ShareButton } from "./ShareButton";

/** Ways to come back to an award: a calendar reminder, or a link sent to a friend or to oneself. */
export function AwardActions({ o }: { o: Opportunity }) {
  const today = useToday();
  const dated = o.status === "active" && o.deadline.date && !(today && isPast(o, today));
  return (
    <div className="-mt-3 flex flex-wrap items-center gap-2">
      {dated && <button type="button" className="btn btn-quiet flex-1 !px-3 text-sm" onClick={() => saveCalendar([o], `${o.id}-deadline.ics`)}>Remind me in my calendar</button>}
      <ShareButton className="btn btn-quiet !px-4 text-sm" />
    </div>
  );
}
