import type { HolidayBalanceResponse } from "@/api/Api";
import { Badge, Card, cx } from "@/components/ui";
import { accountLabel, formatDate } from "@/lib/format";

function Stat({ label, days, hours }: { label: string; days?: number; hours?: number }) {
    const negative = (days ?? 0) < 0;
    return (
        <div className="rounded-lg border border-line p-4">
            <p className="text-xs uppercase tracking-wide text-brand-hover">{label}</p>
            <p className={cx("mt-1 text-2xl font-bold tabular-nums", negative ? "text-danger" : "text-brand")}>
                {(days ?? 0).toFixed(2)} days
            </p>
            <p className="text-xs text-white/60 tabular-nums">
                {(hours ?? 0).toFixed(2)} hours{negative && " · holiday debt"}
            </p>
        </div>
    );
}

export function HolidayBalanceCard({ balance }: { balance: HolidayBalanceResponse }) {
    const periods = [...(balance.periods ?? [])].sort(
        (a, b) =>
            (a.account ?? "").localeCompare(b.account ?? "") ||
            (b.earningFrom ?? "").localeCompare(a.earningFrom ?? ""),
    );

    return (
        <Card title={`Holiday balance (as of ${formatDate(balance.asOf)})`}>
            <div className="mb-6 grid gap-4 sm:grid-cols-2">
                <Stat label="Weeks 1–5" days={balance.weeks1To5?.availableDays} hours={balance.weeks1To5?.availableHours} />
                <Stat label="Week 6" days={balance.week6?.availableDays} hours={balance.week6?.availableHours} />
            </div>

            {periods.length > 0 && (
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                        <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-brand-hover">
                            <th className="py-2 pr-4 font-semibold">Account</th>
                            <th className="py-2 pr-4 font-semibold">Earned in</th>
                            <th className="py-2 pr-4 font-semibold">Usable</th>
                            <th className="py-2 pr-4 text-right font-semibold">Earned</th>
                            <th className="py-2 pr-4 text-right font-semibold">Used</th>
                            <th className="py-2 pr-4 text-right font-semibold">Remaining</th>
                            <th className="py-2 font-semibold"></th>
                        </tr>
                        </thead>
                        <tbody>
                        {periods.map((p, i) => (
                            <tr key={i} className={cx("border-b border-line/60 last:border-0", p.expired && "opacity-50")}>
                                <td className="py-2 pr-4">{accountLabel(p.account)}</td>
                                <td className="py-2 pr-4 tabular-nums">{formatDate(p.earningFrom)} – {formatDate(p.earningTo)}</td>
                                <td className="py-2 pr-4 tabular-nums">{formatDate(p.usableFrom)} – {formatDate(p.usableTo)}</td>
                                <td className="py-2 pr-4 text-right tabular-nums">{p.earnedDays?.toFixed(2)}</td>
                                <td className="py-2 pr-4 text-right tabular-nums">{p.usedDays?.toFixed(2)}</td>
                                <td className="py-2 pr-4 text-right font-semibold tabular-nums">{p.remainingDays?.toFixed(2)}</td>
                                <td className="py-2 space-x-1">
                                    {p.isTransfer && <Badge>Transferred</Badge>}
                                    {p.expired && <Badge>Expired</Badge>}
                                </td>
                            </tr>
                        ))}
                        </tbody>
                    </table>
                </div>
            )}
        </Card>
    );
}