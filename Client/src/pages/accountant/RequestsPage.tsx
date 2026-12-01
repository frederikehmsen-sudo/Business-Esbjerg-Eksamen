import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/api/client";
import type { HolidayRequestResponse, HolidayTransferResponse } from "@/api/Api";
import { getErrorMessage } from "@/api/errors";
import { Alert, Card, PageHeader } from "@/components/ui";
import { DecisionControls, type Decision } from "@/components/DecisionControls";
import { accountLabel, formatDate } from "@/lib/format";

const th = "py-2 pr-4 font-semibold";
const td = "py-3 pr-4";

export default function RequestsPage() {
    const [requests, setRequests] = useState<HolidayRequestResponse[]>([]);
    const [transfers, setTransfers] = useState<HolidayTransferResponse[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    useEffect(() => {
        let cancelled = false;

        Promise.all([api.api.holidayRequestPendingList(), api.api.holidayTransferPendingList()])
            .then(([requestRes, transferRes]) => {
                if (cancelled) return;
                setRequests(requestRes.data);
                setTransfers(transferRes.data);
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
    }, []);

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

    const decideRequest = (r: HolidayRequestResponse, decision: Decision, note: string) =>
        handleDecision(
            () =>
                decision === "approve"
                    ? api.api.holidayRequestApproveCreate(r.id!, { note: note || null })
                    : api.api.holidayRequestDeclineCreate(r.id!, { note: note || null }),
            () => setRequests(list => list.filter(x => x.id !== r.id)),
            `${r.employeeName}'s holiday request was ${decision === "approve" ? "approved" : "declined"}.`,
        );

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
    const sortedRequests = [...requests].sort((a, b) => (a.startDate ?? "").localeCompare(b.startDate ?? ""));

    return (
        <>
            <PageHeader title="Requests" description="Approve or decline pending holiday and transfer requests." />

            <div className="mb-4 space-y-3">
                <Alert kind="success">{success}</Alert>
                <Alert>{error}</Alert>
            </div>

            <div className="space-y-6">
                <Card title={`Holiday requests (${requests.length})`}>
                    {loading ? (
                        <p className="py-6 text-sm text-white/60">Loading…</p>
                    ) : sortedRequests.length === 0 ? (
                        <p className="py-6 text-sm text-white/60">No pending holiday requests.</p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-brand-hover">
                                    <th className={th}>Employee</th>
                                    <th className={th}>Period</th>
                                    <th className={th}>Days</th>
                                    <th className={th}>Account</th>
                                    <th className={th}>Comment</th>
                                    <th className={th}>Requested</th>
                                    <th className="py-2 font-semibold">Decision</th>
                                </tr>
                                </thead>
                                <tbody>
                                {sortedRequests.map(r => (
                                    <tr key={r.id} className="border-b border-line/60 last:border-0 hover:bg-white/5">
                                        <td className={td}>
                                            <Link to={`/accountant/employees/${r.employeeId}`} className="font-semibold text-brand hover:underline">
                                                {r.employeeName}
                                            </Link>
                                        </td>
                                        <td className={`${td} tabular-nums`}>
                                            {formatDate(r.startDate)} – {formatDate(r.endDate)}
                                        </td>
                                        <td className={`${td} tabular-nums`}>{r.workingDays}</td>
                                        <td className={td}>{accountLabel(r.account)}</td>
                                        <td className={`${td} text-white/80`}>{r.comment || "—"}</td>
                                        <td className={`${td} tabular-nums`}>{formatDate(r.createdAt?.slice(0, 10))}</td>
                                        <td className="py-3">
                                            <DecisionControls onDecide={(d, note) => decideRequest(r, d, note)} />
                                        </td>
                                    </tr>
                                ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </Card>

                <Card title={`Transfer requests (${transfers.length})`}>
                    {loading ? (
                        <p className="py-6 text-sm text-white/60">Loading…</p>
                    ) : transfers.length === 0 ? (
                        <p className="py-6 text-sm text-white/60">No pending transfer requests.</p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-brand-hover">
                                    <th className={th}>Employee</th>
                                    <th className={th}>Account</th>
                                    <th className={th}>Earning year from</th>
                                    <th className={th}>Days</th>
                                    <th className={th}>Comment</th>
                                    <th className={th}>Requested</th>
                                    <th className="py-2 font-semibold">Decision</th>
                                </tr>
                                </thead>
                                <tbody>
                                {transfers.map(t => (
                                    <tr key={t.id} className="border-b border-line/60 last:border-0 hover:bg-white/5">
                                        <td className={td}>
                                            <Link to={`/accountant/employees/${t.employeeId}`} className="font-semibold text-brand hover:underline">
                                                {t.employeeName}
                                            </Link>
                                        </td>
                                        <td className={td}>{accountLabel(t.account)}</td>
                                        <td className={`${td} tabular-nums`}>{formatDate(t.fromEarningFrom)}</td>
                                        <td className={`${td} tabular-nums`}>{t.days}</td>
                                        <td className={`${td} text-white/80`}>{t.comment || "—"}</td>
                                        <td className={`${td} tabular-nums`}>{formatDate(t.createdAt?.slice(0, 10))}</td>
                                        <td className="py-3">
                                            <DecisionControls onDecide={(d, note) => decideTransfer(t, d, note)} />
                                        </td>
                                    </tr>
                                ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </Card>
            </div>
        </>
    );
}