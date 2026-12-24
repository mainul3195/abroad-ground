import { Explorer } from "@/components/Explorer";
import { HomeLists } from "@/components/HomeLists";
import { CostSlider, type MonthlyCost } from "@/components/home/CostSlider";
import { Departures } from "@/components/home/Departures";
import { PhoneIntro, TopCountries } from "@/components/home/Intro";
import { Postcards } from "@/components/home/Postcards";
import { RankingGuide } from "@/components/home/RankingGuide";
import { StartPlanner } from "@/components/home/StartPlanner";
import { Story } from "@/components/home/Story";
import { Support } from "@/components/Support";
import { comments, countryFacts, listed, rankings, universities } from "@/lib/data";

/** Only amounts given by the month or year can be compared. One-off bank balances cannot. */
const costs = [...countryFacts.values()].flatMap((c): MonthlyCost[] => {
  const m = c.living ?? c.proofOfFunds;
  if (!m || (m.per !== "month" && m.per !== "year")) return [];
  const share = m.per === "year" ? 12 : 1;
  return [{ code: c.code, min: m.min / share, max: (m.max ?? m.min) / share, currency: m.currency }];
});

/** Takes one postcard from each home country in turn, so the first few are not all alike. */
const mixed = (() => {
  const groups = Map.groupBy(comments, (c) => c.speaker.match(/from ([A-Z][\w ]+)/)?.[1] ?? "other");
  const piles = [...groups.values()].sort((a, b) => a.length - b.length);
  return Array.from({ length: Math.max(...piles.map((p) => p.length)) }, (_, i) => piles.flatMap((p) => p[i] ?? [])).flat();
})();

export default function Home() {
  return (
    <>
      <PhoneIntro />
      <div className="lg:hidden"><Departures opportunities={listed} rows={4} /></div>
      <TopCountries opportunities={listed} />
      <Story opportunities={listed} universities={universities.length} countries={new Set(universities.map((u) => u.country)).size} />
      <Explorer opportunities={listed} />
      <CostSlider costs={costs} />
      <div className="max-lg:hidden"><Departures opportunities={listed} /></div>
      <RankingGuide sources={rankings.sources} />
      <StartPlanner />
      <div className="wrap py-10"><Support title="Enjoying the flight?" action="Tip the crew" /></div>
      <Postcards comments={mixed} />
      <HomeLists opportunities={listed} withFacts={[...countryFacts.keys()]} />
    </>
  );
}
