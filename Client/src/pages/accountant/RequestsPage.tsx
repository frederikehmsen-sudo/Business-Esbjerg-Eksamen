import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/api/client";
import type { HolidayRequestResponse, HolidayRuleSetResponse, HolidayTransferResponse } from "@/api/Api";
import { getErrorMessage } from "@/api/errors";
import { Alert, Badge, Card, PageHeader } from "@/components/ui";
import { DecisionControls, type Decision } from "@/components/DecisionControls";
import { accountLabel, daysBetween, formatDate, formatDays, formatHours, todayIso } from "@/lib/format";
import { periodDates, WARN_WITHIN_DAYS } from "@/lib/holidayRules";

const th = "py-2 pr-4 font-semibold";
const td = "py-3 pr-4";
const headRow = "border-b border-line text-left text-xs uppercase tracking-wide text-brand-hover";
const bodyRow = "border-b border-line/60 last:border-0 hover:bg-white/5";

type Kind = "holiday" | "cancellation";

export default function RequestsPage() {
    const today = todayIso();

    const [requests, setRequests] = useState<HolidayRequestResponse[]>([]);
    const [transfers, setTransfers] = useState<HolidayTransferResponse[]>([]);
    const [rules, setRules] = useState<HolidayRuleSetResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    useEffect(() => {
        let cancelled = false;

        // The rule set is only used to show transfer deadlines, so the page still works without it.
        const rulesCall = api.api
            .holidayRuleSetInForceList({ date: today })
            .then(res => res.data)
            .catch(() => null);

        Promise.all([api.api.holidayRequestPendingList(), api.api.holidayTransferPendingList(), rulesCall])
            .then(([requestRes, transferRes, ruleSet]) => {
                if (cancelled) return;
                setRequests(requestRes.data);
                setTransfers(transferRes.data);
                setRules(ruleSet);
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
    }, [today]);

    /** Runs an approve/decline call, removes the row on success, and shows the result. */
    async function handleDecision(action: () => Promise<unknown>, removeRow: () => void, message: string) {
        setError("");
        setSuccess("");
        try {
            await action();
            removeRow();
            setSuccess(message);
        } catch (err) {
            setError(await getErrorMessage(err));
        }
    }

    const decideRequest = (r: HolidayRequestResponse, kind: Kind, decision: Decision, note: string) => {
        // Approving a cancellation request cancels the holiday. Declining it keeps the holiday approved.
        const message =
            kind === "holiday"
                ? `${r.employeeName}'s holiday request was ${decision === "approve" ? "approved" : "declined"}.`
                : decision === "approve"
                    ? `${r.employeeName}'s holiday ${formatDate(r.startDate)} – ${formatDate(r.endDate)} was cancelled.`
                    : `${r.employeeName}'s cancellation was refused. The holiday is still approved.`;

        return handleDecision(
            () =>
                decision === "approve"
                    ? api.api.holidayRequestApproveCreate(r.id!, { note: note || null })
                    : api.api.holidayRequestDeclineCreate(r.id!, { note: note || null }),
            () => setRequests(list => list.filter(x => x.id !== r.id)),
            message,
        );
    };

    const decideTransfer = (t: HolidayTransferResponse, decision: Decision, note: string) =>
        handleDecision(
            () =>
                decision === "approve"
                    ? api.api.holidayTransferApproveCreate(t.id!, { note: note || null })
                    : api.api.holidayTransferDeclineCreate(t.id!, { note: note || null }),
            () => setTransfers(list => list.filter(x => x.id !== t.id)),
            `${t.employeeName}'s transfer request was ${decision === "approve" ? "approved" : "declined"}.`,
        );

    // Soonest holiday first, so the most urgent requests are on top
    const byStart = (a: HolidayRequestResponse, b: HolidayRequestResponse) =>
        (a.startDate ?? "").localeCompare(b.startDate ?? "");
    const newRequests = requests.filter(r => r.status === "Pending").sort(byStart);
    const cancellations = requests.filter(r => r.status === "CancellationRequested").sort(byStart);

    // Transfers: earliest deadline first
    const transferRows = transfers
        .map(t => ({
            transfer: t,
            dates: rules && t.account && t.fromEarningFrom ? periodDates(rules, t.account, t.fromEarningFrom) : null,
        }))
        .sort((a, b) => (a.dates?.transferDeadline ?? "9999").localeCompare(b.dates?.transferDeadline ?? "9999"));

    function requestTable(rows: HolidayRequestResponse[], kind: Kind, emptyText: string) {
        if (loading) return <p className="py-6 text-sm text-white/60">Loading…</p>;
        if (rows.length === 0) return <p className="py-6 text-sm text-white/60">{emptyText}</p>;

        return (
            <div className="overflow-x-auto">
                <table className="w-full text-sm">
                    <thead>
                    <tr className={headRow}>
                        <th className={th}>Employee</th>
                        <th className={th}>Period</th>
                        <th className={`${th} text-right`}>Hours</th>
                        <th className={`${th} text-right`}>Days</th>
                        <th className={th}>Account</th>
                        <th className={th}>Comment</th>
                        <th className={th}>Requested</th>
                        <th className="py-2 font-semibold">Decision</th>
                    </tr>
                    </thead>
                    <tbody>
                    {rows.map(r => (
                        <tr key={r.id} className={bodyRow}>
                            <td className={td}>
                                <Link to={`/accountant/employees/${r.employeeId}`} className="font-semibold text-brand hover:underline">
                                    {r.employeeName}
                                </Link>
                            </td>
                            <td className={`${td} tabular-nums`}>
                                {formatDate(r.startDate)} – {formatDate(r.endDate)}
                            </td>
                            <td className={`${td} text-right font-semibold tabular-nums`}>{formatHours(r.hours)}</td>
                            <td className={`${td} text-right tabular-nums text-white/70`}>{r.workingDays}</td>
                            <td className={td}>{accountLabel(r.account)}</td>
                            <td className={`${td} text-white/80`}>{r.comment || "—"}</td>
                            <td className={`${td} tabular-nums`}>{formatDate(r.createdAt?.slice(0, 10))}</td>
                            <td className="py-3">
                                <DecisionControls
                                    approveLabel={kind === "holiday" ? "Approve" : "Approve cancellation"}
                                    declineLabel={kind === "holiday" ? "Decline" : "Keep holiday"}
                                    onDecide={(d, note) => decideRequest(r, kind, d, note)}
                                />
                            </td>
                        </tr>
                    ))}
                    </tbody>
                </table>
            </div>
        );
    }

    return (
        <>
            <PageHeader title="Requests" description="Approve or decline pending holiday, cancellation and transfer requests." />

            <div className="mb-4 space-y-3">
                <Alert kind="success">{success}</Alert>
                <Alert>{error}</Alert>
            </div>

            <div className="space-y-6">
                <Card title={`New holiday requests (${newRequests.length})`}>
                    {requestTable(newRequests, "holiday", "No pending holiday requests.")}
                </Card>

                <Card title={`Cancellation requests (${cancellations.length})`}>
                    <p className="mb-4 text-sm text-white/60">
                        The employee wants to cancel holiday that is already approved. Approving cancels the holiday and
                        gives the hours back. "Keep holiday" leaves it approved.
                    </p>
                    {requestTable(cancellations, "cancellation", "No pending cancellation requests.")}
                </Card>

                <Card title={`Transfer requests (${transfers.length})`}>
                    <p className="mb-4 text-sm text-white/60">
                        A written agreement to move unused holiday to the next holiday year. It must be approved before
                        the deadline.
                    </p>
                    {loading ? (
                        <p className="py-6 text-sm text-white/60">Loading…</p>
                    ) : transferRows.length === 0 ? (
                        <p className="py-6 text-sm text-white/60">No pending transfer requests.</p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                <tr className={headRow}>
                                    <th className={th}>Employee</th>
                                    <th className={th}>Account</th>
                                    <th className={th}>Earned in</th>
                                    <th className={th}>Expires</th>
                                    <th className={th}>Deadline</th>
                                    <th className={`${th} text-right`}>Days</th>
                                    <th className={th}>Comment</th>
                                    <th className={th}>Requested</th>
                                    <th className="py-2 font-semibold">Decision</th>
                                </tr>
                                </thead>
                                <tbody>
                                {transferRows.map(({ transfer: t, dates }) => {
                                    const daysLeft = dates ? daysBetween(today, dates.transferDeadline) : null;
                                    return (
                                        <tr key={t.id} className={bodyRow}>
                                            <td className={td}>
                                                <Link to={`/accountant/employees/${t.employeeId}`} className="font-semibold text-brand hover:underline">
                                                    {t.employeeName}
                                                </Link>
                                            </td>
                                            <td className={td}>{accountLabel(t.account)}</td>
                                            <td className={`${td} tabular-nums`}>
                                                {formatDate(t.fromEarningFrom)} – {dates ? formatDate(dates.earningTo) : "…"}
                                            </td>
                                            <td className={`${td} tabular-nums`}>{dates ? formatDate(dates.usableTo) : "—"}</td>
                                            <td className={`${td} tabular-nums`}>
                                                {dates ? (
                                                    <div className="space-y-1">
                                                        <div>{formatDate(dates.transferDeadline)}</div>
                                                        {daysLeft! < 0 ? (
                                                            <Badge tone="danger">Deadline passed</Badge>
                                                        ) : daysLeft! <= WARN_WITHIN_DAYS ? (
                                                            <Badge tone="danger">{daysLeft} days left</Badge>
                                                        ) : null}
                                                    </div>
                                                ) : (
                                                    "—"
                                                )}
                                            </td>
                                            <td className={`${td} text-right tabular-nums`}>{formatDays(t.days)}</td>
                                            <td className={`${td} text-white/80`}>{t.comment || "—"}</td>
                                            <td className={`${td} tabular-nums`}>{formatDate(t.createdAt?.slice(0, 10))}</td>
                                            <td className="py-3">
                                                <DecisionControls onDecide={(d, note) => decideTransfer(t, d, note)} />
                                            </td>
                                        </tr>
                                    );
                                })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </Card>
            </div>
        </>
    );
}