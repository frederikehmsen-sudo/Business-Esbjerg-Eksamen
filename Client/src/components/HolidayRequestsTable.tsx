import { Fragment, useState } from "react";
import type { HolidayRequestResponse } from "@/api/Api";
import { Button, ConfirmButton } from "@/components/ui";
import { HolidayStatusBadge } from "@/components/HolidayStatusBadge";
import { StatusHistory } from "@/components/StatusHistory";
import { accountLabel, formatDate, formatHours, todayIso } from "@/lib/format";

export function HolidayRequestsTable({
                                         requests,
                                         onCancel,
                                     }: {
    requests: HolidayRequestResponse[];
    // Only given on the employees own page. Shows a cancel button on requests that can be cancelled
    onCancel?: (request: HolidayRequestResponse) => Promise<void>;
}) {
    const [openId, setOpenId] = useState<string | null>(null);
    const today = todayIso();
    const sorted = [...requests].sort((a, b) => (b.startDate ?? "").localeCompare(a.startDate ?? ""));

    if (sorted.length === 0) return <p className="text-sm text-white/60">No holiday requests yet.</p>;
    
    const cancelLabel = (r: HolidayRequestResponse) => {
        if (r.status === "Pending") return "Cancel";
        if (r.status === "Approved" && (r.startDate ?? "") > today) return "Request cancellation";
        return null;
    };

    return (
        <div className="overflow-x-auto">
            <table className="w-full text-sm">
                <thead>
                <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-brand-hover">
                    <th className="py-2 pr-4 font-semibold">Period</th>
                    <th className="py-2 pr-4 text-right font-semibold">Hours</th>
                    <th className="py-2 pr-4 text-right font-semibold">Days</th>
                    <th className="py-2 pr-4 font-semibold">Account</th>
                    <th className="py-2 pr-4 font-semibold">Status</th>
                    <th className="py-2 pr-4 font-semibold">Comment</th>
                    <th className="py-2 font-semibold"></th>
                </tr>
                </thead>
                <tbody>
                {sorted.map(r => {
                    const label = onCancel ? cancelLabel(r) : null;
                    return (
                        <Fragment key={r.id}>
                            <tr className="border-b border-line/60">
                                <td className="py-3 pr-4 tabular-nums">{formatDate(r.startDate)} – {formatDate(r.endDate)}</td>
                                <td className="py-3 pr-4 text-right font-semibold tabular-nums">{formatHours(r.hours)}</td>
                                <td className="py-3 pr-4 text-right tabular-nums text-white/70">{r.workingDays}</td>
                                <td className="py-3 pr-4">{accountLabel(r.account)}</td>
                                <td className="py-3 pr-4"><HolidayStatusBadge status={r.status} /></td>
                                <td className="py-3 pr-4 text-white/80">{r.comment || "—"}</td>
                                <td className="py-3 text-right">
                                    <div className="inline-flex flex-wrap justify-end gap-2">
                                        {label && onCancel && (
                                            <ConfirmButton label={label} confirmLabel="Yes, cancel" onConfirm={() => onCancel(r)} />
                                        )}
                                        <Button variant="secondary" size="sm" onClick={() => setOpenId(openId === r.id ? null : r.id!)}>
                                            {openId === r.id ? "Hide history" : "History"}
                                        </Button>
                                    </div>
                                </td>
                            </tr>
                            {openId === r.id && (
                                <tr className="border-b border-line/60 bg-white/5">
                                    <td colSpan={7} className="px-4 py-3">
                                        <StatusHistory kind="request" id={r.id!} />
                                    </td>
                                </tr>
                            )}
                        </Fragment>
                    );
                })}
                </tbody>
            </table>
        </div>
    );
}