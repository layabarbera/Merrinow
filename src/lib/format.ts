export const when = (iso: string, timeZone = "UTC") => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone, ...(timeZone === "UTC" ? { timeZoneName: "short" as const } : {}) }).format(new Date(iso));
export const num = (n: number) => n.toLocaleString("en-IN");
export const rupees = (paise: number) => `₹${(paise / 100).toLocaleString("en-IN", { minimumFractionDigits: paise % 100 ? 2 : 0 })}`;
