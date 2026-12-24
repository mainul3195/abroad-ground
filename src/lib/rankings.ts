import type { RankingId, Rankings } from "./schema";

/** "=22", "101-150" and "1401+" all sort by the first number in them. */
export const rankValue = (rank: string) => Number(rank.match(/\d+/)![0]);

/** University ids in the order a ranking puts them. Those it leaves out are not returned. */
export const rankedIds = (ranks: Rankings["ranks"], by: RankingId) =>
  Object.keys(ranks)
    .filter((id) => ranks[id][by])
    .sort((a, b) => rankValue(ranks[a][by]!) - rankValue(ranks[b][by]!) || a.localeCompare(b));
