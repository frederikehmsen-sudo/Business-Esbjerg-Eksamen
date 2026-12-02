import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/api/client";
import type { CalendarDayOffResponse, CalendarEntryResponse, EmployeeResponse } from "@/api/Api";
import { getErrorMessage } from "@/api/errors";
import { Alert, Button, Card, cx } from "@/components/ui";
import { formatDate, statusLabel, todayIso, weekdayShort } from "@/lib/format";

// Month helpers. Months are "YYYY-MM" strings; UTC so timezones can't shift the day.
function daysInMonth(month: string): string[] {
    const [y, m] = month.split("-").map(Number);
    const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
    return Array.from({ length: count }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`);
}

function shiftMonth(month: string, delta: number): string {
    const [y, m] = month.split("-").map(Number);
    return new Date(Date.UTC(y, m - 1 + delta, 1)).toISOString().slice(0, 7);
}

function monthLabel(month: string): string {
    return new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-GB", {
        month: "long",
        year: "numeric",
        timeZone: "UTC",
    });
}

function isWeekend(iso: string): boolean {
    const day = new Date(`${iso}T00:00:00Z`).getUTCDay();
    return day === 0 || day === 6;
}

/** Was the employee employed on this day? */
function employedOn(e: EmployeeResponse, iso: string): boolean {
    return (e.startDate ?? "") <= iso && (!e.endDate || e.endDate >= iso);
}

// Approved holiday is still booked while a cancellation is waiting, so both count as "away".
const AWAY = new Set(["Approved", "CancellationRequested"]);

const statusColor: Record<string, string> = {
    Approved: "bg-success",
    Pending: "bg-brand/50",
    CancellationRequested: "bg-danger/60",
};

const legend = [
    { label: "Approved", color: "bg-success" },
    { label: "Pending", color: "bg-brand/50" },
    { label: "Cancellation requested", color: "bg-danger/60" },
    { label: "Weekend / day off", color: "border border-line" },
];

type Row = { id: string; name: string; entries: CalendarEntryResponse[] };

export function HolidayCalendar({
                                    employeeLink,
                                    employees,
                                }: {
    employeeLink?: (employeeId: string) => string;
    /**
     * Everyone in the company. When given, people without holiday get a row too,
     * and the "Present" count can be shown (it needs the head count).
     */
    employees?: EmployeeResponse[];
}) {
    const today = todayIso();
    const [month, setMonth] = useState(() => today.slice(0, 7));
    const [entries, setEntries] = useState<CalendarEntryResponse[]>([]);
    const [daysOff, setDaysOff] = useState<CalendarDayOffResponse[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const days = daysInMonth(month);
    const monthStart = days[0];
    const monthLast = days[days.length - 1];

    useEffect(() => {
        let cancelled = false;
        const monthDays = daysInMonth(month);
        const range = { from: monthDays[0], to: monthDays[monthDays.length - 1] };

        setLoading(true);
        setError("");

        Promise.all([api.api.holidayRequestCalendarList(range), api.api.calendarDayOffList(range)])
            .then(([entriesRes, daysOffRes]) => {
                if (cancelled) return;
                setEntries(entriesRes.data);
                setDaysOff(daysOffRes.data);
            })
            .catch(async err => {
                if (!cancelled) setError(await getErrorMessage(err));
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [month]);

    // One row per employee, sorted by name. Everyone employed this month gets a row if we know who they are.
    const staff = (employees ?? []).filter(e => (e.startDate ?? "") <= monthLast && (!e.endDate || e.endDate >= monthStart));
    const rowsById = new Map<string, Row>();
    for (const e of staff) rowsById.set(e.id!, { id: e.id!, name: e.name ?? "Unknown", entries: [] });
    for (const e of entries) {
        const id = e.employeeId!;
        if (!rowsById.has(id)) rowsById.set(id, { id, name: e.employeeName ?? "Unknown", entries: [] });
        rowsById.get(id)!.entries.push(e);
    }
    const rows = [...rowsById.values()].sort((a, b) => a.name.localeCompare(b.name));

    const dayOffNames = new Map(daysOff.map(d => [d.date!, d.name ?? "Day off"]));
    const isOff = (iso: string) => isWeekend(iso) || dayOffNames.has(iso);

    const entryOn = (row: Row, iso: string) =>
        row.entries.find(e => (e.startDate ?? "") <= iso && iso <= (e.endDate ?? ""));

    // Per-day totals (only for working days; nobody is "away" on a weekend or public holiday)
    const totals = days.map(d => {
        if (isOff(d)) return null;
        let away = 0;
        let pending = 0;
        for (const row of rows) {
            const status = entryOn(row, d)?.status ?? "";
            if (AWAY.has(status)) away++;
            else if (status === "Pending") pending++;
        }
        const headCount = employees ? staff.filter(e => employedOn(e, d)).length : null;
        return { away, pending, present: headCount == null ? null : headCount - away };
    });

    const totalRow = (label: string, value: (t: NonNullable<(typeof totals)[number]>) => number | null, hint: string) => (
        <tr>
            <td className="sticky left-0 z-10 whitespace-nowrap bg-surface pr-3 pt-1 text-xs font-semibold uppercase tracking-wide text-brand-hover" title={hint}>
                {label}
            </td>
            {totals.map((t, i) => {
                const v = t ? value(t) : null;
                return (
                    <td
                        key={days[i]}
                        className={cx(
                            "h-7 w-7 pt-1 text-center tabular-nums",
                            v ? "font-semibold text-white" : "text-white/30",
                            days[i] === today && "text-brand",
                        )}
                    >
                        {t ? v ?? "" : ""}
                    </td>
                );
            })}
        </tr>
    );

    return (
        <Card
            title={monthLabel(month)}
            actions={
                <div className="flex items-center gap-2">
                    <Button variant="secondary" size="sm" aria-label="Previous month" onClick={() => setMonth(m => shiftMonth(m, -1))}>
                        ←
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => setMonth(today.slice(0, 7))}>
                        Today
                    </Button>
                    <Button variant="secondary" size="sm" aria-label="Next month" onClick={() => setMonth(m => shiftMonth(m, 1))}>
                        →
                    </Button>
                </div>
            }
        >
            <div className="mb-4">
                <Alert>{error}</Alert>
            </div>

            {loading ? (
                <p className="py-6 text-sm text-white/60">Loading…</p>
            ) : rows.length === 0 ? (
                <p className="py-6 text-sm text-white/60">No planned holiday in {monthLabel(month)}.</p>
            ) : (
                <div className="overflow-x-auto">
                    <table className="border-separate border-spacing-0.5 text-xs">
                        <thead>
                        <tr>
                            <th className="sticky left-0 z-10 bg-surface pr-3 text-left font-semibold uppercase tracking-wide text-brand-hover">
                                Employee
                            </th>
                            {days.map(d => (
                                <th
                                    key={d}
                                    title={dayOffNames.get(d)}
                                    className={cx(
                                        "w-7 text-center font-normal",
                                        isOff(d) ? "text-white/30" : "text-white/70",
                                        d === today && "font-bold text-brand",
                                    )}
                                >
                                    <div>{weekdayShort(d).slice(0, 1)}</div>
                                    <div className="tabular-nums">{Number(d.slice(8))}</div>
                                </th>
                            ))}
                        </tr>
                        </thead>
                        <tbody>
                        {rows.map(row => (
                            <tr key={row.id}>
                                <td className="sticky left-0 z-10 whitespace-nowrap bg-surface pr-3 text-sm">
                                    {employeeLink ? (
                                        <Link to={employeeLink(row.id)} className="font-semibold text-brand hover:underline">
                                            {row.name}
                                        </Link>
                                    ) : (
                                        row.name
                                    )}
                                </td>
                                {days.map(d => {
                                    const entry = entryOn(row, d);
                                    const off = isOff(d);
                                    return (
                                        <td
                                            key={d}
                                            title={
                                                entry
                                                    ? `${row.name}: ${statusLabel(entry.status)}, ${formatDate(entry.startDate)} – ${formatDate(entry.endDate)}`
                                                    : dayOffNames.get(d)
                                            }
                                            className={cx(
                                                "h-7 w-7 rounded",
                                                entry
                                                    ? statusColor[entry.status ?? ""] ?? "bg-white/30"
                                                    : off
                                                        ? "border border-line"
                                                        : "bg-white/5",
                                                entry && off && "opacity-40",
                                                d === today && "ring-1 ring-brand",
                                            )}
                                        />
                                    );
                                })}
                            </tr>
                        ))}
                        </tbody>
                        <tfoot className="border-t border-line">
                        {totalRow("Away", t => t.away, "Approved holiday (incl. waiting cancellations)")}
                        {totalRow("Pending", t => t.pending, "Requests not decided yet")}
                        {employees && totalRow("Present", t => t.present, "Employed that day and not on approved holiday")}
                        </tfoot>
                    </table>
                </div>
            )}

            <div className="mt-4 flex flex-wrap gap-4 text-xs text-white/70">
                {legend.map(l => (
                    <span key={l.label} className="flex items-center gap-2">
                        <span className={cx("size-3 rounded", l.color)} />
                        {l.label}
                    </span>
                ))}
            </div>
        </Card>
    );
}