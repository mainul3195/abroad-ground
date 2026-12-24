import countries from "i18n-iso-countries";
import en from "i18n-iso-countries/langs/en.json";
import { CONTINENTS, type Continent } from "./regions";

countries.registerLocale(en);

/** Short everyday names where the ISO label is long or dated. */
const NAMES: Record<string, string> = {
  US: "United States", GB: "United Kingdom", KR: "South Korea", KP: "North Korea", TR: "Türkiye",
  CI: "Côte d'Ivoire", CD: "DR Congo", CG: "Congo", RU: "Russia", IR: "Iran", SY: "Syria", TZ: "Tanzania",
  VE: "Venezuela", BO: "Bolivia", MD: "Moldova", LA: "Laos", VN: "Vietnam", FM: "Micronesia", CZ: "Czechia",
  MK: "North Macedonia", PS: "Palestine", TW: "Taiwan", HK: "Hong Kong", MO: "Macao", CN: "China",
  BN: "Brunei", CV: "Cabo Verde", GM: "The Gambia", BS: "The Bahamas", VA: "Vatican City", XK: "Kosovo",
  SZ: "Eswatini", TL: "Timor-Leste", NL: "Netherlands", LY: "Libya", MM: "Myanmar",
};

export type Place = { code: string; name: string; slug: string; continent: Continent };

const slugify = (name: string) =>
  name.normalize("NFD").replace(/[\u0300-\u036f']/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const PLACES: Place[] = (Object.entries(CONTINENTS) as [Continent, string][])
  .flatMap(([continent, codes]) =>
    codes.split(" ").map((code) => {
      const name = NAMES[code] ?? countries.getName(code, "en") ?? code;
      return { code, name, slug: slugify(name), continent };
    }),
  )
  .sort((a, b) => a.name.localeCompare(b.name));

const byCode = new Map(PLACES.map((p) => [p.code, p]));
const bySlug = new Map(PLACES.map((p) => [p.slug, p]));

export const placeByCode = (code: string) => byCode.get(code);
export const placeBySlug = (slug: string) => bySlug.get(slug);
export const placeName = (code: string) =>
  byCode.get(code)?.name ?? countries.getName(code, "en") ?? code;

const WITH_THE = new Set("US GB NL PH AE DO CF MV MH SB KM CD CG SC".split(" "));
/** The name as it reads in a sentence: "in the United States". */
export const inPlace = (code: string) => (WITH_THE.has(code) ? "the " : "") + placeName(code).replace(/^The /, "the ");

/** Regional indicator letters, which render as a flag on most systems. */
export const flag = (code: string) =>
  String.fromCodePoint(...[...code].map((c) => 0x1f1a5 + c.charCodeAt(0)));

/** ISO numeric (as used by the map file) to alpha-2. */
export const numericToAlpha2 = (id: string) => countries.numericToAlpha2(id);
