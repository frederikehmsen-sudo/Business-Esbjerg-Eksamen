import { useEffect, useState, type FormEvent } from "react";
import { api } from "@/api/client";
import { DayOffType, type CalendarDayOffResponse } from "@/api/Api";
import { getErrorMessage } from "@/api/errors";
import { Alert, Badge, Button, Card, ConfirmButton, Input, PageHeader, Select } from "@/components/ui";
import { monthNames } from "@/lib/holidayRules";
import { dayOffTypeLabel, formatDate, todayIso, weekdayShort } from "@/lib/format";

const MAX_YEARS_AHEAD = 5; // same limit as the backend's generate endpoint

export default function CalendarPage() {
    const today = todayIso();
    const thisYear = Number(today.slice(0, 4));

    const [year, setYear] = useState(thisYear);
    const [reloadKey, setReloadKey] = useState(0);
    const [days, setDays] = useState<CalendarDayOffResponse[]>([]);
    const [loading, setLoading] = useState(true);
    const [listError, setListError] = useState("");

    // Add form
    const [date, setDate] = useState(today);
    const [name, setName] = useState("");
    const [type, setType] = useState<DayOffType>(DayOffType.CompanyDayOff);
    const [adding, setAdding] = useState(false);
    const [addError, setAddError] = useState("");
    const [addSuccess, setAddSuccess] = useState("");

    // Generate
    const [generating, setGenerating] = useState(false);
    const [generateError, setGenerateError] = useState("");
    const [generateSuccess, setGenerateSuccess] = useState("");

    const reload = () => setReloadKey(k => k + 1);

    useEffect(() => {
        let cancelled = false;
        setListError("");
        api.api
            .calendarDayOffList({ from: `${year}-01-01`, to: `${year}-12-31` })
            .then(res => {
                if (!cancelled) setDays(res.data);
            })
            .catch(async err => {
                if (!cancelled) setListError(await getErrorMessage(err));
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [year, reloadKey]);

    async function handleAdd(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (adding) return;

        setAdding(true);
        setAddError("");
        setAddSuccess("");
        try {
            await api.api.calendarDayOffCreate({ date, name, type });
            setAddSuccess(`"${name}" on ${formatDate(date)} was added.`);
            setName("");
            setYear(Number(date.slice(0, 4))); // show the year the day was added to
            reload();
        } catch (err) {
            setAddError(await getErrorMessage(err));
        } finally {
            setAdding(false);
        }
    }

    async function handleGenerate() {
        if (generating) return;

        setGenerating(true);
        setGenerateError("");
        setGenerateSuccess("");
        try {
            const res = await api.api.calendarDayOffGenerateCreate(year);
            setGenerateSuccess(
                res.data.length > 0
                    ? `${res.data.length} public holidays were added for ${year}.`
                    : `Nothing to add. All public holidays for ${year} already exist or are in the past.`,
            );
            reload();
        } catch (err) {
            setGenerateError(await getErrorMessage(err));
        } finally {
            setGenerating(false);
        }
    }

    async function handleDelete(day: CalendarDayOffResponse) {
        setListError("");
        try {
            await api.api.calendarDayOffDelete(day.id!);
            reload();
        } catch (err) {
            setListError(await getErrorMessage(err));
        }
    }

    const sorted = [...days].sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""));
    const byMonth = monthNames
        .map((month, i) => ({ month, days: sorted.filter(d => Number(d.date?.slice(5, 7)) === i + 1) }))
        .filter(group => group.days.length > 0);

    const canGenerate = year >= thisYear && year <= thisYear + MAX_YEARS_AHEAD;

    return (
        <>
            <PageHeader
                title="Calendar"
                description="Public holidays and company days off. These never count as holiday days. Past days are locked."
                actions={
                    <div className="flex items-center gap-2">
                        <Button variant="secondary" size="sm" aria-label="Previous year" onClick={() => setYear(y => y - 1)}>
                            ←
                        </Button>
                        <span className="w-14 text-center text-lg font-bold tabular-nums text-brand">{year}</span>
                        <Button variant="secondary" size="sm" aria-label="Next year" onClick={() => setYear(y => y + 1)}>
                            →
                        </Button>
                    </div>
                }
            />

            <div className="grid items-start gap-6 lg:grid-cols-3">
                <Card
                    title={`Days off in ${year}`}
                    actions={<span className="text-sm text-white/50">{sorted.length} days</span>}
                    className="lg:col-span-2"
                >
                    <div className="mb-4">
                        <Alert>{listError}</Alert>
                    </div>

                    {loading && sorted.length === 0 ? (
                        <p className="text-sm text-white/60">Loading…</p>
                    ) : byMonth.length === 0 ? (
                        <p className="text-sm text-white/60">No days off in {year}.</p>
                    ) : (
                        <div className="space-y-6">
                            {byMonth.map(group => (
                                <section key={group.month}>
                                    <h3 className="mb-1 text-xs font-bold uppercase tracking-wide text-brand-hover">
                                        {group.month}
                                    </h3>
                                    <table className="w-full text-sm">
                                        <tbody>
                                        {group.days.map(day => {
                                            const isPast = (day.date ?? "") < today;
                                            return (
                                                <tr key={day.id} className="border-b border-line/60 last:border-0">
                                                    <td className="w-28 py-2 pr-3 tabular-nums">{formatDate(day.date)}</td>
                                                    <td className="w-12 py-2 pr-3 text-white/60">{weekdayShort(day.date!)}</td>
                                                    <td className="py-2 pr-3 font-semibold">{day.name}</td>
                                                    <td className="w-40 py-2 pr-3">
                                                        <Badge tone={day.type === "CompanyDayOff" ? "success" : "muted"}>
                                                            {dayOffTypeLabel(day.type)}
                                                        </Badge>
                                                    </td>
                                                    <td className="w-44 py-2 text-right">
                                                        {isPast ? (
                                                            <span className="text-xs text-white/40">Locked</span>
                                                        ) : (
                                                            <ConfirmButton
                                                                label="Delete"
                                                                confirmLabel="Yes, delete"
                                                                onConfirm={() => handleDelete(day)}
                                                            />
                                                        )}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                        </tbody>
                                    </table>
                                </section>
                            ))}
                        </div>
                    )}
                </Card>

                <div className="space-y-6">
                    <Card title="Add day off">
                        <form onSubmit={handleAdd} className="space-y-4">
                            <Input
                                label="Date"
                                type="date"
                                min={today}
                                value={date}
                                onChange={e => setDate(e.target.value)}
                                disabled={adding}
                                required
                            />
                            <Input
                                label="Name"
                                placeholder="e.g. Company day"
                                minLength={2}
                                maxLength={100}
                                value={name}
                                onChange={e => setName(e.target.value)}
                                disabled={adding}
                                required
                            />
                            <Select
                                label="Type"
                                value={type}
                                onChange={e => setType(e.target.value as DayOffType)}
                                disabled={adding}
                            >
                                <option value={DayOffType.CompanyDayOff}>Company day off</option>
                                <option value={DayOffType.PublicHoliday}>Public holiday</option>
                            </Select>
                            <Alert>{addError}</Alert>
                            <Alert kind="success">{addSuccess}</Alert>
                            <div className="flex justify-end">
                                <Button type="submit" disabled={adding}>
                                    {adding ? "Adding…" : "Add day off"}
                                </Button>
                            </div>
                        </form>
                    </Card>

                    <Card title="Danish public holidays">
                        <p className="mb-4 text-sm text-white/60">
                            Adds all Danish public holidays for {year}. Days that already exist or are in the past are
                            skipped.
                        </p>
                        <div className="space-y-4">
                            <Alert>{generateError}</Alert>
                            <Alert kind="success">{generateSuccess}</Alert>
                            {!canGenerate && (
                                <p className="text-xs text-white/50">
                                    Only possible for {thisYear}–{thisYear + MAX_YEARS_AHEAD}.
                                </p>
                            )}
                            <div className="flex justify-end">
                                <Button variant="secondary" onClick={handleGenerate} disabled={!canGenerate || generating}>
                                    {generating ? "Generating…" : `Generate for ${year}`}
                                </Button>
                            </div>
                        </div>
                    </Card>
                </div>
            </div>
        </>
    );
}