import { Fragment, useState } from "react";
import type { HolidayRuleSetResponse, HolidayTransferResponse } from "@/api/Api";
import { Button, ConfirmButton } from "@/components/ui";
import { HolidayStatusBadge } from "@/components/HolidayStatusBadge";
import { StatusHistory } from "@/components/StatusHistory";
import { accountLabel, formatDate, formatDays } from "@/lib/format";
import { periodDates } from "@/lib/holidayRules";

export function HolidayTransfersTable({
                                          transfers,
                                          rules,
                                          onCancel,
                                      }: {
    transfers: HolidayTransferResponse[];
    /** The rule set in force. Used to show the whole earning period and the deadline. */
    rules?: HolidayRuleSetResponse | null;
    /** Only given on the employee's own page. Pending transfers get a cancel button. */
    onCancel?: (transfer: HolidayTransferResponse) => Promise<void>;
}) {
    const [openId, setOpenId] = useState<string | null>(null);
    const sorted = [...transfers].sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));

    if (sorted.length === 0) return <p className="text-sm text-white/60">No transfer requests yet.</p>;

    return (
        <div className="overflow-x-auto">
            <table className="w-full text-sm">
                <thead>
                <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-brand-hover">
                    <th className="py-2 pr-4 font-semibold">Account</th>
                    <th className="py-2 pr-4 font-semibold">Earned in</th>
                    <th className="py-2 pr-4 font-semibold">Deadline</th>
                    <th className="py-2 pr-4 text-right font-semibold">Days</th>
                    <th className="py-2 pr-4 font-semibold">Status</th>
                    <th className="py-2 pr-4 font-semibold">Comment</th>
                    <th className="py-2 font-semibold"></th>
                </tr>
                </thead>
                <tbody>
                {sorted.map(t => {
                    const dates = rules && t.account && t.fromEarningFrom
                        ? periodDates(rules, t.account, t.fromEarningFrom)
                        : null;
                    return (
                        <Fragment key={t.id}>
                            <tr className="border-b border-line/60">
                                <td className="py-3 pr-4">{accountLabel(t.account)}</td>
                                <td className="py-3 pr-4 tabular-nums">
                                    {formatDate(t.fromEarningFrom)}{dates && ` – ${formatDate(dates.earningTo)}`}
                                </td>
                                <td className="py-3 pr-4 tabular-nums">{dates ? formatDate(dates.transferDeadline) : "—"}</td>
                                <td className="py-3 pr-4 text-right tabular-nums">{formatDays(t.days)}</td>
                                <td className="py-3 pr-4"><HolidayStatusBadge status={t.status} /></td>
                                <td className="py-3 pr-4 text-white/80">{t.comment || "—"}</td>
                                <td className="py-3 text-right">
                                    <div className="inline-flex flex-wrap justify-end gap-2">
                                        {onCancel && t.status === "Pending" && (
                                            <ConfirmButton label="Cancel" confirmLabel="Yes, cancel" onConfirm={() => onCancel(t)} />
                                        )}
                                        <Button variant="secondary" size="sm" onClick={() => setOpenId(openId === t.id ? null : t.id!)}>
                                            {openId === t.id ? "Hide history" : "History"}
                                        </Button>
                                    </div>
                                </td>
                            </tr>
                            {openId === t.id && (
                                <tr className="border-b border-line/60 bg-white/5">
                                    <td colSpan={7} className="px-4 py-3">
                                        <StatusHistory kind="transfer" id={t.id!} />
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