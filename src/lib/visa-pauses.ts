import pauses from "../../knowledge/visa-pauses.json";

/** Countries that have stopped giving new student visas to some nationalities. */
export const VISA_PAUSES = pauses;
export const pauseAt = (host: string) => VISA_PAUSES.find((p) => p.host === host);
export const isPaused = (host: string, passport: string) => !!pauseAt(host)?.countries.includes(passport);
