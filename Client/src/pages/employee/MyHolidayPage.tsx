import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { api } from "@/api/client";
import type {
    HolidayBalanceResponse,
    HolidayRequestResponse,
    HolidayRuleSetResponse,
    WorkScheduleResponse,
} from "@/api/Api";
import { getErrorMessage } from "@/api/errors";
import { Alert, Badge, Button, Card, PageHeader, fieldClass, cx } from "@/components/ui";
import { HolidayBalanceCard } from "@/components/HolidayBalanceCard";
import { HolidayRequestsTable } from "@/components/HolidayRequestsTable";
import { weekdays } from "@/components/WeeklyScheduleFields";
import { formatDate, formatTime, todayIso } from "@/lib/format";

export default function MyHolidayPage() {
    const navigate = useNavigate();
    const location = useLocation();
    // Message from the request page after a new request was sent
    const createdMessage = (location.state as { created?: string } | null)?.created;
    const today = todayIso();

    const [balance, setBalance] = useState<HolidayBalanceResponse | null>(null);
    const [requests, setRequests] = useState<HolidayRequestResponse[]>([]);
    const [schedules, setSchedules] = useState<WorkScheduleResponse[]>([]);
    const [rules, setRules] = useState<HolidayRuleSetResponse | null>(null);
    const [asOf, setAsOf] = useState(today);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [balanceError, setBalanceError] = useState("");

    // My requests, my schedules and the rule set in force
    const load = useCallback(async () => {
        try {
            const [requestsRes, schedulesRes, ruleSet] = await Promise.all([
                api.api.holidayRequestMeList(),
                api.api.workScheduleMeList(),
                // Only used to flag deadlines, so a missing rule set must not break the page.
                api.api.holidayRuleSetInForceList({ date: todayIso() }).then(r => r.data).catch(() => null),
            ]);
            setRequests(requestsRes.data);
            setSchedules(schedulesRes.data);
            setRules(ruleSet);
            setError("");
        } catch (err) {
            setError(await getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, []);

    // My balance on the chosen date ("how much could I take if I wait until December?")
    const loadBalance = useCallback(async () => {
        try {
            const res = await api.api.holidayRequestBalanceMeList({ date: asOf });
            setBalance(res.data);
            setBalanceError("");
        } catch (err) {
            setBalanceError(await getErrorMessage(err));
        }
    }, [asOf]);

    useEffect(() => {
        load();
    }, [load]);

    useEffect(() => {
        loadBalance();
    }, [loadBalance]);

    /**
     * Pending request = it is cancelled right away.
     * Approved request = it becomes "Cancellation requested" and the accountant must approve it.
     */
    async function handleCancel(r: HolidayRequestResponse) {
        setError("");
        setSuccess("");
        try {
            const res = await api.api.holidayRequestCancelCreate(r.id!, {});
            setSuccess(
                res.data.status === "Cancelled"
                    ? `Your request ${formatDate(r.startDate)} – ${formatDate(r.endDate)} was cancelled.`
                    : `Cancellation requested for ${formatDate(r.startDate)} – ${formatDate(r.endDate)}. ` +
                    "The holiday stays approved until the accountant approves the cancellation.",
            );
            await Promise.all([load(), loadBalance()]);
        } catch (err) {
            setError(await getErrorMessage(err));
        }
    }

    const datePicker = (
        <div className="flex items-center gap-2">
            <label htmlFor="balance-as-of" className="text-sm text-white/70">
                As of
            </label>
            <input
                id="balance-as-of"
                type="date"
                value={asOf}
                onChange={e => e.target.value && setAsOf(e.target.value)}
                className={cx(fieldClass, "w-40 py-1")}
            />
            {asOf !== today && (
                <Button variant="secondary" size="sm" onClick={() => setAsOf(today)}>
                    Today
                </Button>
            )}
        </div>
    );

    return (
        <>
            <PageHeader
                title="My holiday"
                description={balance?.employeeName ?? undefined}
                actions={<Button onClick={() => navigate("/employee/request")}>Request holiday</Button>}
            />

            <div className="mb-4 space-y-3">
                {createdMessage && !success && <Alert kind="success">{createdMessage}</Alert>}
                <Alert kind="success">{success}</Alert>
                <Alert>{error}</Alert>
            </div>

            <div className="space-y-6">
                {balance ? (
                    <HolidayBalanceCard balance={balance} rules={rules} actions={datePicker} />
                ) : (
                    <Card title="Holiday balance" actions={datePicker}>
                        {balanceError ? <Alert>{balanceError}</Alert> : <p className="text-sm text-white/60">Loading balance…</p>}
                    </Card>
                )}
                {balance && balanceError && <Alert>{balanceError}</Alert>}
                <p className="-mt-3 text-xs text-white/50">
                    Pick a future date to see how much holiday you will have earned by then.
                </p>

                <Card title="My holiday requests">
                    <p className="mb-4 text-sm text-white/60">
                        A pending request can be cancelled straight away. Approved holiday that has not started yet needs
                        the accountant to approve the cancellation.
                    </p>
                    {loading ? (
                        <p className="text-sm text-white/60">Loading…</p>
                    ) : (
                        <HolidayRequestsTable requests={requests} onCancel={handleCancel} />
                    )}
                </Card>

                <Card title="My work schedule">
                    <p className="mb-4 text-sm text-white/60">
                        Used to work out how many hours a day of holiday costs. Only accounting or the system owner can
                        change it.
                    </p>
                    <ScheduleTable schedules={schedules} />
                </Card>
            </div>
        </>
    );
}

/** Read-only list of my schedule periods, newest first. */
function ScheduleTable({ schedules }: { schedules: WorkScheduleResponse[] }) {
    const today = todayIso();
    const sorted = [...schedules].sort((a, b) => (b.validFrom ?? "").localeCompare(a.validFrom ?? ""));

    if (sorted.length === 0) return <p className="text-sm text-white/60">No schedule yet.</p>;

    return (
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
                {sorted.map(s => {
                    const isCurrent = (s.validFrom ?? "") <= today && (!s.validTo || s.validTo >= today);
                    const isUpcoming = (s.validFrom ?? "") > today;
                    return (
                        <tr key={s.id} className="border-b border-line/60 last:border-0 align-top">
                            <td className="py-3 pr-4">
                                <div className="tabular-nums">
                                    {formatDate(s.validFrom)} – {s.validTo ? formatDate(s.validTo) : "onwards"}
                                </div>
                                <div className="mt-1">
                                    {isCurrent && <Badge tone="success">Current</Badge>}
                                    {isUpcoming && <Badge>Upcoming</Badge>}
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
                            <td className="py-3 text-right font-semibold tabular-nums">{(s.weeklyHours ?? 0).toFixed(2)}</td>
                        </tr>
                    );
                })}
                </tbody>
            </table>
        </div>
    );
}