import { Fragment, useState } from "react";
import type { HolidayTransferResponse } from "@/api/Api";
import { Button } from "@/components/ui";
import { HolidayStatusBadge } from "@/components/HolidayStatusBadge";
import { StatusHistory } from "@/components/StatusHistory";
import { accountLabel, formatDate } from "@/lib/format";

export function HolidayTransfersTable({ transfers }: { transfers: HolidayTransferResponse[] }) {
    const [openId, setOpenId] = useState<string | null>(null);
    const sorted = [...transfers].sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));

    if (sorted.length === 0) return <p className="text-sm text-white/60">No transfer requests yet.</p>;

    return (
        <div className="overflow-x-auto">
            <table className="w-full text-sm">
                <thead>
                <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-brand-hover">
                    <th className="py-2 pr-4 font-semibold">Account</th>
                    <th className="py-2 pr-4 font-semibold">Earning year from</th>
                    <th className="py-2 pr-4 font-semibold">Days</th>
                    <th className="py-2 pr-4 font-semibold">Status</th>
                    <th className="py-2 pr-4 font-semibold">Comment</th>
                    <th className="py-2 font-semibold"></th>
                </tr>
                </thead>
                <tbody>
                {sorted.map(t => (
                    <Fragment key={t.id}>
                        <tr className="border-b border-line/60">
                            <td className="py-3 pr-4">{accountLabel(t.account)}</td>
                            <td className="py-3 pr-4 tabular-nums">{formatDate(t.fromEarningFrom)}</td>
                            <td className="py-3 pr-4 tabular-nums">{t.days}</td>
                            <td className="py-3 pr-4"><HolidayStatusBadge status={t.status} /></td>
                            <td className="py-3 pr-4 text-white/80">{t.comment || "—"}</td>
                            <td className="py-3 text-right">
                                <Button variant="secondary" size="sm" onClick={() => setOpenId(openId === t.id ? null : t.id!)}>
                                    {openId === t.id ? "Hide history" : "History"}
                                </Button>
                            </td>
                        </tr>
                        {openId === t.id && (
                            <tr className="border-b border-line/60 bg-white/5">
                                <td colSpan={6} className="px-4 py-3">
                                    <StatusHistory kind="transfer" id={t.id!} />
                                </td>
                            </tr>
                        )}
                    </Fragment>
                ))}
                </tbody>
            </table>
        </div>
    );
}