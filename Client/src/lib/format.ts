// Today's date as "YYYY-MM-DD"
export function todayIso(): string {
    return new Date().toLocaleDateString("sv-SE");
}

/** "2026-11-27" -> "27-11-2026". Splits the string instead of using Date, so timezones can't shift the day. */
export function formatDate(iso?: string | null): string {
    if (!iso) return "—";
    const [year, month, day] = iso.split("-");
    return `${day}-${month}-${year}`;
}

/** Hours are the unit the case prefers: always two decimals. 37 -> "37.00 h" */
export function formatHours(hours?: number | null): string {
    return `${(hours ?? 0).toFixed(2)} h`;
}

/** 4.5 -> "4.50 days", 1 -> "1.00 day" */
export function formatDays(days?: number | null): string {
    const value = days ?? 0;
    return `${value.toFixed(2)} ${Math.abs(value) === 1 ? "day" : "days"}`;
}

export function employmentTypeLabel(type?: string | null): string {
    if (type === "FullTime") return "Full time";
    if (type === "PartTime") return "Part time";
    return type ?? "—";
}

/** "2026-11-30" + 1 -> "2026-12-01". Uses UTC so daylight saving can't shift the date. */
export function addDays(iso: string, days: number): string {
    const date = new Date(`${iso}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
}

/** "2026-09-01" + 16 -> "2028-01-01". Only used with the 1st of a month, like the backend's DateOnly.AddMonths. */
export function addMonths(iso: string, months: number): string {
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(Date.UTC(y, m - 1 + months, d)).toISOString().slice(0, 10);
}

/** Last day of a month as "YYYY-MM-DD". */
export function monthEnd(year: number, month: number): string {
    return new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
}

/** Whole days from one date to another (negative if "to" is before "from"). */
export function daysBetween(fromIso: string, toIso: string): number {
    const from = Date.parse(`${fromIso}T00:00:00Z`);
    const to = Date.parse(`${toIso}T00:00:00Z`);
    return Math.round((to - from) / 86_400_000);
}

/** "08:00:00" -> "08:00" */
export function formatTime(time?: string | null): string {
    return time ? time.slice(0, 5) : "";
}

/** "2026-12-24" -> "Thu". Uses UTC so the timezone can't change the day. */
export function weekdayShort(iso: string): string {
    return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" });
}

export function dayOffTypeLabel(type?: string | null): string {
    if (type === "PublicHoliday") return "Public holiday";
    if (type === "CompanyDayOff") return "Company day off";
    return type ?? "—";
}

export function accountLabel(account?: string | null): string {
    if (account === "Weeks1To5") return "Weeks 1–5";
    if (account === "Week6") return "Week 6";
    return account ?? "—";
}

export function statusLabel(status?: string | null): string {
    if (status === "CancellationRequested") return "Cancellation requested";
    return status ?? "—";
}

/** "2026-12-01T10:48:51Z" -> "01.12.2026 11.48" */
export function formatDateTime(iso?: string | null): string {
    if (!iso) return "—";
    return new Date(iso).toLocaleString("da-DK", { dateStyle: "short", timeStyle: "short" });
}