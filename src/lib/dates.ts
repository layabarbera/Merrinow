export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAYS_IN = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]; // 2027

export const isoOf = (month: number, day: number) => `2027-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
export const daysIn = (month: number) => DAYS_IN[month - 1];
export const ALL_DAYS = DAYS_IN.flatMap((n, m) => Array.from({ length: n }, (_, d) => isoOf(m + 1, d + 1)));
export const isCampaignDay = (v: unknown): v is string => typeof v === "string" && ALL_DAYS.includes(v);
/** "2027-03-10" becomes "10 March". Never includes a year. */
export const pretty = (iso: string) => `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;
export const weekdayIndex = (iso: string) => (new Date(`${iso}T00:00:00Z`).getUTCDay() + 6) % 7;
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);
export function inDays(n: number) { return n === 0 ? "today" : n === 1 ? "tomorrow" : `in ${n} days`; }
export const validZone = (z: unknown): z is string => { if (typeof z !== "string" || !/^[A-Za-z_]+(\/[A-Za-z0-9_+-]+){0,2}$/.test(z)) return false; try { new Intl.DateTimeFormat("en", { timeZone: z }); return true; } catch { return false; } };
/** The calendar date at a moment, in a time zone: "2027-03-10". */
export const dateIn = (at: string, timeZone: string) => new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(at));
