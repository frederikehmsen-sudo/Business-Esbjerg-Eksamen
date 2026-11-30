import { useState, type FormEvent } from "react";
import { api } from "@/api/client";
import type { EmployeeResponse, WorkScheduleResponse } from "@/api/Api";
import { getErrorMessage } from "@/api/errors";
import { Alert, Badge, Button, Card, Input } from "@/components/ui";
import {
    WeeklyScheduleFields,
    defaultWeek,
    toWeeklyHoursRequest,
    validateWeek,
    weekFromSchedule,
    weekdays,
} from "@/components/WeeklyScheduleFields";
import { addDays, formatDate, formatTime, todayIso } from "@/lib/format";

function PeriodBadge({ schedule }: { schedule: WorkScheduleResponse }) {
    const today = todayIso();
    if ((schedule.validFrom ?? "") > today) return <Badge>Upcoming</Badge>;
    if (!schedule.validTo || schedule.validTo >= today) return <Badge tone="success">Current</Badge>;
    return null;
}

export function EmployeeSchedulesCard({
                                          employee,
                                          schedules,
                                          onChanged,
                                      }: {
    employee: EmployeeResponse;
    schedules: WorkScheduleResponse[];
    onChanged: () => Promise<void>;
}) {
    const sorted = [...schedules].sort((a, b) => (b.validFrom ?? "").localeCompare(a.validFrom ?? ""));
    const latest = sorted[0];
    const canAdd = employee.endDate == null;

    // The backend requires a new period to start after the latest one
    const minValidFrom = latest?.validFrom ? addDays(latest.validFrom, 1) : (employee.startDate ?? todayIso());

    const [adding, setAdding] = useState(false);
    const [validFrom, setValidFrom] = useState("");
    const [week, setWeek] = useState(defaultWeek());
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    function startAdding() {
        const today = todayIso();
        setValidFrom(today > minValidFrom ? today : minValidFrom);
        setWeek(weekFromSchedule(latest));
        setError("");
        setSuccess("");
        setAdding(true);
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (saving) return;

        const weekError = validateWeek(week);
        if (weekError) {
            setError(weekError);
            return;
        }

        setSaving(true);
        setError("");
        try {
            await api.api.workScheduleEmployeeCreate(employee.id!, {
                ...toWeeklyHoursRequest(week),
                validFrom,
            });
            setAdding(false);
            setSuccess(`New schedule from ${formatDate(validFrom)} was added.`);
            await onChanged();
        } catch (err) {
            setError(await getErrorMessage(err));
        } finally {
            setSaving(false);
        }
    }

    return (
        <Card
            title="Work schedules"
            actions={
                canAdd && !adding ? (
                    <Button variant="secondary" onClick={startAdding}>
                        Add schedule period
                    </Button>
                ) : undefined
            }
        >
            {!canAdd && (
                <p className="mb-4 text-sm text-white/60">Employment has an end date, so no new schedules can be added.</p>
            )}

            <div className="mb-4">
                <Alert kind="success">{success}</Alert>
            </div>

            {sorted.length === 0 ? (
                <p className="text-sm text-white/60">No schedules yet.</p>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                        <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-brand-hover">
                            <th className="py-2 pr-4 font-semibold">Period</th>
                            {weekdays.map(d => (
                                <th key={d.key} className="py-2 pr-4 font-semibold">
                                    {d.label.slice(0, 3)}
                                </th>
                            ))}
                            <th className="py-2 text-right font-semibold">Hours/week</th>
                        </tr>
                        </thead>
                        <tbody>
                        {sorted.map(s => (
                            <tr key={s.id} className="border-b border-line/60 last:border-0 align-top">
                                <td className="py-3 pr-4">
                                    <div className="tabular-nums">
                                        {formatDate(s.validFrom)} – {s.validTo ? formatDate(s.validTo) : "onwards"}
                                    </div>
                                    <div className="mt-1">
                                        <PeriodBadge schedule={s} />
                                    </div>
                                </td>
                                {weekdays.map(({ key, label }) => {
                                    const day = s.days?.find(d => d.day === label);
                                    return (
                                        <td key={key} className="py-3 pr-4 tabular-nums text-white/80">
                                            {day?.from ? `${formatTime(day.from)}–${formatTime(day.to)}` : "—"}
                                        </td>
                                    );
                                })}
                                <td className="py-3 text-right font-semibold tabular-nums">
                                    {(s.weeklyHours ?? 0).toFixed(2)}
                                </td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>
            )}

            {adding && (
                <form onSubmit={handleSubmit} className="mt-6 space-y-4 border-t border-line pt-6">
                    <h3 className="font-bold text-brand">New schedule period</h3>
                    <div className="max-w-xs">
                        <Input
                            label="Valid from"
                            type="date"
                            min={minValidFrom}
                            hint={latest ? "The current period ends the day before." : undefined}
                            value={validFrom}
                            onChange={e => setValidFrom(e.target.value)}
                            disabled={saving}
                            required
                        />
                    </div>
                    <WeeklyScheduleFields value={week} onChange={setWeek} disabled={saving} />
                    <Alert>{error}</Alert>
                    <div className="flex justify-end gap-2">
                        <Button variant="secondary" onClick={() => setAdding(false)} disabled={saving}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={saving}>
                            {saving ? "Saving…" : "Save schedule"}
                        </Button>
                    </div>
                </form>
            )}
        </Card>
    );
}