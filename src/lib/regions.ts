import type { Region } from "./schema";

const list = (codes: string) => new Set(codes.split(" "));

const EU = "AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE";

/** DEVELOPING is left out on purpose: each funder uses its own list, so it can only lead to "check". */
export const REGION_MEMBERS: Partial<Record<Region, Set<string>>> = {
  EU: list(EU),
  EEA: list(`${EU} IS LI NO`),
  COMMONWEALTH: list(
    "AG AU BS BD BB BZ BW BN CM CA CY DM SZ FJ GA GM GH GD GY IN JM KE KI LS MW MY MV MT MU MZ NA NR NZ NG PK PG RW KN LC VC WS SC SL SG SB ZA LK TZ TG TO TT TV UG GB VU ZM",
  ),
  OIC: list(
    "AF AL DZ AZ BH BD BJ BN BF CM TD KM CI DJ EG GA GM GN GW GY ID IR IQ JO KZ KW KG LB LY MY MV ML MR MA MZ NE NG OM PK PS QA SA SN SL SO SD SR SY TJ TG TN TR TM UG AE UZ YE",
  ),
  AFRICA: list(
    "DZ AO BJ BW BF BI CM CV CF TD KM CG CD CI DJ EG GQ ER SZ ET GA GM GH GN GW KE LS LR LY MG MW ML MR MU MA MZ NA NE NG RW ST SN SC SL SO ZA SS SD TZ TG TN UG EH ZM ZW",
  ),
  LATIN_AMERICA: list("AR BO BR CL CO CR CU DO EC SV GT HN MX NI PA PY PE UY VE"),
  ASEAN: list("BN KH ID LA MY MM PH SG TH TL VN"),
};

/** Long-standing high-income economies that development scholarships do not serve. */
export const HIGH_INCOME = list(
  `${EU} IS LI NO CH GB US CA AU NZ JP KR SG HK TW MO IL AE QA KW SA BH BN MC SM AD VA`,
);

export const REGION_LABEL: Record<Region, string> = {
  EU: "the European Union",
  EEA: "the European Economic Area",
  COMMONWEALTH: "the Commonwealth",
  OIC: "OIC member states",
  ASEAN: "ASEAN",
  AFRICA: "Africa",
  LATIN_AMERICA: "Latin America",
  DEVELOPING: "developing countries",
};

export const CONTINENTS = {
  Africa:
    "DZ AO BJ BW BF BI CM CV CF TD KM CG CD CI DJ EG GQ ER SZ ET GA GM GH GN GW KE LS LR LY MG MW ML MR MU MA MZ NA NE NG RW ST SN SC SL SO ZA SS SD TZ TG TN UG EH ZM ZW",
  Asia: "AF AM AZ BH BD BT BN KH CN GE HK IN ID IR IQ IL JP JO KZ KW KG LA LB MO MY MV MN MM NP KP OM PK PS PH QA SA SG KR LK SY TW TJ TH TL TR TM AE UZ VN YE",
  Europe:
    "AL AD AT BY BE BA BG HR CY CZ DK EE FI FR DE GR HU IS IE IT XK LV LI LT LU MT MD MC ME NL MK NO PL PT RO RU SM RS SK SI ES SE CH UA GB VA",
  "North America": "AG BS BB BZ CA CR CU DM DO SV GD GL GT HT HN JM MX NI PA PR KN LC VC TT US",
  "South America": "AR BO BR CL CO EC GY PY PE SR UY VE",
  Oceania: "AU FJ KI MH FM NR NC NZ NU PW PG PF WS SB TO TV VU WF",
} as const;

export type Continent = keyof typeof CONTINENTS;
