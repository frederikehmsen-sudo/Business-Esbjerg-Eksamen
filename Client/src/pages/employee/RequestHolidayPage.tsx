import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/api/client";
import {
    HolidayAccount,
    type HolidayBalanceResponse,
    type HolidayRequestPreviewResponse,
    type HolidayRuleSetResponse,
} from "@/api/Api";
import { getErrorMessage } from "@/api/errors";
import { Alert, Button, Card, Input, PageHeader, Select } from "@/components/ui";
import { accountLabel, formatDate, formatHours, todayIso, weekdayShort } from "@/lib/format";
import { monthNames } from "@/lib/holidayRules";

// The backend expects the account as a number: 0 = Weeks 1–5, 1 = Week 6
const accounts = [
    { value: HolidayAccount.Value0, label: "Weeks 1–5" },
    { value: HolidayAccount.Value1, label: "Week 6" },
];

export default function RequestHolidayPage() {
    const navigate = useNavigate();
    const today = todayIso();

    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    const [account, setAccount] = useState<HolidayAccount>(HolidayAccount.Value0);
    const [comment, setComment] = useState("");

    const [preview, setPreview] = useState<HolidayRequestPreviewResponse | null>(null);
    const [balance, setBalance] = useState<HolidayBalanceResponse | null>(null);
    const [rules, setRules] = useState<HolidayRuleSetResponse | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    // Balance today and the rules in force, shown as help next to the form
    useEffect(() => {
        let cancelled = false;
        api.api.holidayRequestBalanceMeList({ date: today })
            .then(res => !cancelled && setBalance(res.data))
            .catch(() => {});
        api.api.holidayRuleSetInForceList({ date: today })
            .then(res => !cancelled && setRules(res.data))
            .catch(() => {});
        return () => {
            cancelled = true;
        };
    }, [today]);

    // Any change to the form makes the old preview wrong, so throw it away
    function changed<T>(setter: (value: T) => void) {
        return (value: T) => {
            setter(value);
            setPreview(null);
            setError("");
        };
    }

    const request = () => ({
        startDate,
        endDate,
        account,
        comment: comment.trim() || null,
    });

    // Step 1: ask the backend what the holiday costs. It also checks notice, balance and overlaps.
    async function handlePreview(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (busy) return;
        if (endDate < startDate) {
            setError("The end date cannot be before the start date.");
            return;
        }

        setBusy(true);
        setError("");
        try {
            const res = await api.api.holidayRequestPreviewCreate(request());
            setPreview(res.data);
        } catch (err) {
            setPreview(null);
            setError(await getErrorMessage(err));
        } finally {
            setBusy(false);
        }
    }

    // Step 2: send the request to the accountant
    async function handleSubmit() {
        if (busy) return;
        setBusy(true);
        setError("");
        try {
            await api.api.holidayRequestCreate(request());
            navigate("/employee/holiday", {
                state: {
                    created: `Your holiday ${formatDate(startDate)} – ${formatDate(endDate)} was sent to the accountant.`,
                },
            });
        } catch (err) {
            setError(await getErrorMessage(err));
            setBusy(false);
        }
    }

    const week6Enabled = rules?.week6Enabled ?? true;

    return (
        <>
            <PageHeader
                title="Request holiday"
                description="Check what the holiday costs first, then send it to the accountant for approval."
            />

            <div className="grid gap-6 lg:grid-cols-3">
                <form onSubmit={handlePreview} className="space-y-6 lg:col-span-2">
                    <Card title="Holiday">
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Input
                                label="First day"
                                type="date"
                                min={today}
                                value={startDate}
                                onChange={e => changed(setStartDate)(e.target.value)}
                                disabled={busy}
                                required
                            />
                            <Input
                                label="Last day"
                                type="date"
                                min={startDate || today}
                                value={endDate}
                                onChange={e => changed(setEndDate)(e.target.value)}
                                disabled={busy}
                                required
                            />
                            <Select
                                label="Take from"
                                value={account}
                                onChange={e => changed(setAccount)(Number(e.target.value) as HolidayAccount)}
                                disabled={busy}
                            >
                                {accounts
                                    .filter(a => week6Enabled || a.value === HolidayAccount.Value0)
                                    .map(a => (
                                        <option key={a.value} value={a.value}>
                                            {a.label}
                                        </option>
                                    ))}
                            </Select>
                            <Input
                                label="Comment (optional)"
                                maxLength={500}
                                value={comment}
                                onChange={e => changed(setComment)(e.target.value)}
                                disabled={busy}
                            />
                        </div>
                    </Card>

                    <Alert>{error}</Alert>

                    {!preview && (
                        <div className="flex justify-end">
                            <Button type="submit" disabled={busy}>
                                {busy ? "Checking…" : "Check holiday"}
                            </Button>
                        </div>
                    )}

                    {preview && (
                        <Card title={`Cost: ${formatHours(preview.totalHours)}`}>
                            <p className="mb-4 text-sm text-white/60">
                                Taken from {accountLabel(preview.account)}. Weekends, public holidays and days you don't
                                work are free.
                            </p>
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead>
                                    <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-brand-hover">
                                        <th className="py-2 pr-4 font-semibold">Day</th>
                                        <th className="py-2 pr-4 font-semibold">Date</th>
                                        <th className="py-2 text-right font-semibold">Hours</th>
                                    </tr>
                                    </thead>
                                    <tbody>
                                    {(preview.days ?? []).map(d => (
                                        <tr key={d.date} className="border-b border-line/60 last:border-0">
                                            <td className="py-2 pr-4">{weekdayShort(d.date!)}</td>
                                            <td className="py-2 pr-4 tabular-nums">{formatDate(d.date)}</td>
                                            <td className="py-2 text-right tabular-nums">{formatHours(d.hours)}</td>
                                        </tr>
                                    ))}
                                    </tbody>
                                    <tfoot>
                                    <tr>
                                        <td colSpan={2} className="pt-3 font-semibold">
                                            Total ({preview.days?.length ?? 0} working days)
                                        </td>
                                        <td className="pt-3 text-right font-semibold tabular-nums">
                                            {formatHours(preview.totalHours)}
                                        </td>
                                    </tr>
                                    </tfoot>
                                </table>
                            </div>

                            <div className="mt-6 flex justify-end gap-2">
                                <Button variant="secondary" onClick={() => setPreview(null)} disabled={busy}>
                                    Change
                                </Button>
                                <Button onClick={handleSubmit} disabled={busy}>
                                    {busy ? "Sending…" : "Send request"}
                                </Button>
                            </div>
                        </Card>
                    )}
                </form>

                <div className="space-y-6">
                    <Card title="Available today">
                        {balance ? (
                            <dl className="space-y-2 text-sm">
                                <div className="flex justify-between">
                                    <dt className="text-white/70">Weeks 1–5</dt>
                                    <dd className="font-semibold tabular-nums">{formatHours(balance.weeks1To5?.availableHours)}</dd>
                                </div>
                                {week6Enabled && (
                                    <div className="flex justify-between">
                                        <dt className="text-white/70">Week 6</dt>
                                        <dd className="font-semibold tabular-nums">{formatHours(balance.week6?.availableHours)}</dd>
                                    </div>
                                )}
                            </dl>
                        ) : (
                            <p className="text-sm text-white/60">Loading…</p>
                        )}
                        <p className="mt-3 text-xs text-white/50">
                            You keep earning holiday, so a later holiday may be possible even if today's balance is too
                            low. See "My holiday" for the balance on a future date.
                        </p>
                    </Card>

                    {rules && (
                        <Card title="Rules">
                            <ul className="list-disc space-y-2 pl-5 text-sm text-white/80">
                                <li>
                                    Main holiday ({rules.mainHolidayDays} days in a row,{" "}
                                    {monthNames[(rules.mainHolidayWindowStartMonth ?? 1) - 1]}–
                                    {monthNames[(rules.mainHolidayWindowEndMonth ?? 1) - 1]}) needs{" "}
                                    {rules.noticeMainHolidayMonths} month(s) notice.
                                </li>
                                <li>Other holiday needs {rules.noticeOtherHolidayMonths} month(s) notice.</li>
                                <li>
                                    You may go up to {rules.maxHolidayDebtDays} days into holiday debt on weeks 1–5. It
                                    must be paid back by the end of{" "}
                                    {monthNames[(rules.debtClearedByMonth ?? 1) - 1]}.
                                </li>
                            </ul>
                        </Card>
                    )}
                </div>
            </div>
        </>
    );
}