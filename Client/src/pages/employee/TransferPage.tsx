import { useCallback, useEffect, useState, type FormEvent } from "react";
import { api } from "@/api/client";
import {
    HolidayAccount,
    type HolidayBalanceResponse,
    type HolidayRuleSetResponse,
    type HolidayTransferResponse,
} from "@/api/Api";
import { getErrorMessage } from "@/api/errors";
import { Alert, Button, Card, Input, PageHeader, Select } from "@/components/ui";
import { HolidayTransfersTable } from "@/components/HolidayTransfersTable";
import { accountLabel, formatDate, formatDays, todayIso } from "@/lib/format";
import { periodDates } from "@/lib/holidayRules";

export default function TransferPage() {
    const today = todayIso();

    const [balance, setBalance] = useState<HolidayBalanceResponse | null>(null);
    const [rules, setRules] = useState<HolidayRuleSetResponse | null>(null);
    const [transfers, setTransfers] = useState<HolidayTransferResponse[]>([]);
    const [loading, setLoading] = useState(true);

    const [periodKey, setPeriodKey] = useState("");
    const [days, setDays] = useState("");
    const [comment, setComment] = useState("");
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const load = useCallback(async () => {
        try {
            const [balanceRes, transfersRes, ruleSet] = await Promise.all([
                api.api.holidayRequestBalanceMeList({ date: todayIso() }),
                api.api.holidayTransferMeList(),
                api.api.holidayRuleSetInForceList({ date: todayIso() }).then(r => r.data).catch(() => null),
            ]);
            setBalance(balanceRes.data);
            setTransfers(transfersRes.data);
            setRules(ruleSet);
        } catch (err) {
            setError(await getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    const maxDays = rules?.maxTransferDays ?? 0;

    // Holiday years I can transfer from: earned (not itself a transfer), not expired,
    // something left, and the deadline has not passed.
    const options = (balance?.periods ?? [])
        .filter(p => !p.isTransfer && !p.expired && (p.remainingDays ?? 0) > 0)
        .map(p => {
            const dates = rules ? periodDates(rules, p.account!, p.earningFrom!) : null;
            return { period: p, key: `${p.account}|${p.earningFrom}`, deadline: dates?.transferDeadline ?? "" };
        })
        .filter(o => o.deadline >= today);

    const selected = options.find(o => o.key === periodKey);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (saving || !selected) return;

        setSaving(true);
        setError("");
        setSuccess("");
        try {
            await api.api.holidayTransferCreate({
                // The backend expects the account as a number: 0 = Weeks 1–5, 1 = Week 6
                account: selected.period.account === "Week6" ? HolidayAccount.Value1 : HolidayAccount.Value0,
                fromEarningFrom: selected.period.earningFrom,
                days: Number(days),
                comment: comment.trim() || null,
            });
            setSuccess("Your transfer request was sent to the accountant.");
            setPeriodKey("");
            setDays("");
            setComment("");
            await load();
        } catch (err) {
            setError(await getErrorMessage(err));
        } finally {
            setSaving(false);
        }
    }

    async function handleCancel(t: HolidayTransferResponse) {
        setError("");
        setSuccess("");
        try {
            await api.api.holidayTransferCancelCreate(t.id!, {});
            setSuccess("Your transfer request was cancelled.");
            await load();
        } catch (err) {
            setError(await getErrorMessage(err));
        }
    }

    return (
        <>
            <PageHeader
                title="Transfer holiday"
                description="Ask to move unused holiday to the next holiday year. This needs a written agreement, so the accountant must approve it."
            />

            <div className="mb-4 space-y-3">
                <Alert kind="success">{success}</Alert>
                <Alert>{error}</Alert>
            </div>

            <div className="space-y-6">
                <Card title="New transfer request">
                    {loading ? (
                        <p className="text-sm text-white/60">Loading…</p>
                    ) : maxDays <= 0 ? (
                        <p className="text-sm text-white/60">Transferring holiday is not allowed under the current rules.</p>
                    ) : options.length === 0 ? (
                        <p className="text-sm text-white/60">You have no holiday that can be transferred right now.</p>
                    ) : (
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <p className="text-sm text-white/60">At most {formatDays(maxDays)} can be transferred.</p>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <Select
                                    label="Holiday year"
                                    value={periodKey}
                                    onChange={e => setPeriodKey(e.target.value)}
                                    disabled={saving}
                                    required
                                >
                                    <option value="">Choose…</option>
                                    {options.map(o => (
                                        <option key={o.key} value={o.key}>
                                            {accountLabel(o.period.account)}: earned {formatDate(o.period.earningFrom)} –{" "}
                                            {formatDate(o.period.earningTo)} ({formatDays(o.period.remainingDays)} left)
                                        </option>
                                    ))}
                                </Select>
                                <Input
                                    label="Days to transfer"
                                    type="number"
                                    min={0.01}
                                    max={maxDays}
                                    step={0.01}
                                    value={days}
                                    onChange={e => setDays(e.target.value)}
                                    disabled={saving}
                                    required
                                />
                                <div className="sm:col-span-2">
                                    <Input
                                        label="Comment (optional)"
                                        maxLength={500}
                                        value={comment}
                                        onChange={e => setComment(e.target.value)}
                                        disabled={saving}
                                    />
                                </div>
                            </div>

                            {selected && (
                                <p className="text-sm text-white/70">
                                    This holiday expires on {formatDate(selected.period.usableTo)}. The request must be
                                    approved by {formatDate(selected.deadline)}.
                                </p>
                            )}

                            <div className="flex justify-end">
                                <Button type="submit" disabled={saving || !selected}>
                                    {saving ? "Sending…" : "Send transfer request"}
                                </Button>
                            </div>
                        </form>
                    )}
                </Card>

                <Card title="My transfer requests">
                    {loading ? (
                        <p className="text-sm text-white/60">Loading…</p>
                    ) : (
                        <HolidayTransfersTable transfers={transfers} rules={rules} onCancel={handleCancel} />
                    )}
                </Card>
            </div>
        </>
    );
}