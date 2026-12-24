import { Explorer } from "@/components/Explorer";
import { HomeLists } from "@/components/HomeLists";
import { countryFacts, opportunities } from "@/lib/data";

export default function Home() {
  return (
    <>
      <Explorer opportunities={opportunities} />
      <HomeLists opportunities={opportunities} withFacts={[...countryFacts.keys()]} />
    </>
  );
}
