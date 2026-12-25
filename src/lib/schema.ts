import { z } from "zod";

/** ISO 3166-1 alpha-2, upper case. */
export const Iso2 = z.string().regex(/^[A-Z]{2}$/);
const IsoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const Source = z.object({
  url: z.url(),
  title: z.string().min(1),
  /** official = the body that runs the scheme, university or visa system. */
  kind: z.enum(["official", "secondary"]),
  checked: IsoDate,
});

export const Level = z.enum(["bachelor", "master", "phd", "research", "short"]);

/** Amounts stay in the currency the source quotes. Omit a value rather than guess it. */
export const Money = z.object({
  min: z.number().nonnegative(),
  max: z.number().nonnegative().optional(),
  currency: z.string().regex(/^[A-Z]{3}$/),
  per: z.enum(["month", "year", "semester", "programme", "once"]),
  note: z.string().optional(),
});

export const Region = z.enum([
  "EU",
  "EEA",
  "COMMONWEALTH",
  "OIC",
  "ASEAN",
  "AFRICA",
  "LATIN_AMERICA",
  "DEVELOPING",
]);

/**
 * Who may apply, by citizenship.
 * open   = any nationality except `exclude`
 * listed = only `countries` and `regions`, minus `exclude`
 * check  = restricted, but the full list could not be confirmed
 */
export const Eligibility = z.object({
  mode: z.enum(["open", "listed", "check"]),
  countries: z.array(Iso2).default([]),
  regions: z.array(Region).default([]),
  exclude: z.array(Iso2).default([]),
  excludeRegions: z.array(Region).default([]),
  note: z.string().optional(),
});

export const Deadline = z.object({
  /** confirmed = published for the coming cycle; estimated = based on a past cycle. */
  status: z.enum(["confirmed", "estimated", "varies", "unknown"]),
  date: IsoDate.optional(),
  text: z.string(),
});

export const Opportunity = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string(),
  provider: z.string(),
  type: z.enum(["government", "university", "multilateral", "foundation"]),
  hosts: z.union([z.literal("ANY"), z.array(Iso2).min(1)]),
  universityId: z.string().optional(),
  levels: z.array(Level).min(1),
  fields: z.array(z.string()).default([]),
  funding: z.enum(["full", "partial", "tuition", "varies"]),
  covers: z.array(z.string()),
  stipend: Money.optional(),
  eligibility: Eligibility,
  requirements: z.array(z.string()).default([]),
  /** What to send, only as the source lists it. */
  documents: z.array(z.string()).default([]),
  /** How to apply, in order. */
  steps: z.array(z.string()).default([]),
  deadline: Deadline,
  url: z.url(),
  summary: z.string(),
  status: z.enum(["active", "paused", "ended"]).default("active"),
  sources: z.array(Source).min(1),
});

export const University = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string(),
  country: Iso2,
  city: z.string(),
  url: z.url(),
  /** Institution number in OpenAlex, the open index of research behind the professor search. */
  openalex: z.string().regex(/^I\d+$/).optional(),
  tuition: Money.optional(),
  note: z.string().optional(),
  sources: z.array(Source).min(1),
});

export const Country = z.object({
  code: Iso2,
  tier: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  summary: z.string(),
  portal: z.url().optional(),
  tuition: z.array(z.object({ label: z.string(), amount: Money })).default([]),
  living: Money.optional(),
  visaFee: Money.optional(),
  proofOfFunds: Money.optional(),
  workRights: z.string().optional(),
  postStudy: z.string().optional(),
  intakes: z.array(z.string()).default([]),
  language: z.string().optional(),
  /** Fields we looked for and could not confirm. Shown to visitors. */
  gaps: z.array(z.string()).default([]),
  sources: z.array(Source).default([]),
});

export const Comment = z.object({
  id: z.string(),
  country: Iso2,
  opportunityId: z.string().optional(),
  /** Our own short summary of what the student said. Not a quotation; the source has the original words. */
  summary: z.string().min(20).max(320),
  /** Role only, such as "Master's student from Bangladesh". No names. */
  speaker: z.string(),
  context: z.enum(["official-testimonial", "personal-blog", "forum", "news-interview"]),
  date: z.string().optional(),
  source: Source,
});

export type Source = z.infer<typeof Source>;
export type Level = z.infer<typeof Level>;
export type Money = z.infer<typeof Money>;
export type Region = z.infer<typeof Region>;
export type Eligibility = z.infer<typeof Eligibility>;
export type Opportunity = z.infer<typeof Opportunity>;
export const RANKINGS = ["qs", "the", "arwu", "cwur", "leiden"] as const;
export const Rankings = z.object({
  checked: z.iso.date(),
  sources: z.array(z.object({
    id: z.enum(RANKINGS),
    name: z.string(),
    full: z.string(),
    edition: z.string(),
    publisher: z.string(),
    url: z.url(),
    method: z.url(),
    /** Finishes the sentence "Choose this if". */
    best: z.string(),
    measures: z.string(),
    /** The publisher's credit line. QS sets this wording as a condition of use. */
    notice: z.string(),
    /** The publisher's site allows its page to be shown in a frame. */
    frame: z.boolean(),
    /** We may list positions ourselves. False for THE, whose terms do not allow copying. */
    table: z.boolean(),
  })),
  ranks: z.record(z.string(), z.partialRecord(z.enum(RANKINGS), z.string().regex(/^(=?\d+|\d+-\d+|\d+\+)$/))),
});

export type Rankings = z.infer<typeof Rankings>;
export type RankingId = (typeof RANKINGS)[number];
export type University = z.infer<typeof University>;
export type Country = z.infer<typeof Country>;
export type Comment = z.infer<typeof Comment>;

const Twelve = z.array(z.number()).length(12);
/** An average year in one city, January first. Written by scripts/climate_build.py. */
export const Climate = z.object({
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
  height: z.number(),
  /** Average daily high and low, °C. */
  hi: Twelve,
  lo: Twelve,
  /** Millimetres of rain and melted snow. */
  rain: Twelve,
  /** Days with 2 mm or more. */
  wet: Twelve,
  /** Days with snowfall. */
  snow: Twelve,
  cloud: Twelve,
  humid: Twelve,
  wind: Twelve,
  /** Highs and lows come from the city's own weather service through the WMO. */
  wmo: z.boolean().optional(),
});
export type Climate = z.infer<typeof Climate>;

export const Scenes = z.object({
  /** The land around each city, chosen by hand. It only shapes the drawing. */
  lands: z.record(z.string(), z.enum(["mountain", "hills", "plain", "coast", "desert", "tropic", "city"])),
  /** Sights a city is known for, which weather figures cannot show. */
  special: z.array(z.object({
    cities: z.array(z.string()).min(1),
    month: z.number().int().min(1).max(12),
    scene: z.enum(["cherry", "tulip", "jacaranda", "aurora", "autumn"]),
    text: z.string().min(1),
    source: Source,
  })),
});
export type Scenes = z.infer<typeof Scenes>;
export type Sight = Scenes["special"][number];
