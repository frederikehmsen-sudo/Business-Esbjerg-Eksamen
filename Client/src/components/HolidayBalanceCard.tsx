import type { ReactNode } from "react";
import type { HolidayBalanceResponse, HolidayRuleSetResponse } from "@/api/Api";
import { Badge, Card, cx } from "@/components/ui";
import { accountLabel, formatDate, formatDays, formatHours } from "@/lib/format";
import { periodFlags } from "@/lib/holidayRules";

/** One account. Hours are the main unit (case clarification); days are shown underneath for reference. */
function Stat({ label, days, hours }: { label: string; days?: number; hours?: number }) {
    const negative = (hours ?? 0) < 0;
    return (
        <div className="rounded-lg border border-line p-4">
            <p className="text-xs uppercase tracking-wide text-brand-hover">{label}</p>
            <p className={cx("mt-1 text-2xl font-bold tabular-nums", negative ? "text-danger" : "text-brand")}>
                {formatHours(hours)}
            </p>
            <p className="text-xs text-white/60 tabular-nums">
                {formatDays(days)}
                {negative && " · holiday debt"}
            </p>
        </div>
    );
}

export function HolidayBalanceCard({
                                       balance,
                                       rules,
                                       actions,
                                   }: {
    balance: HolidayBalanceResponse;
    /** The rule set in force. Only used to flag upcoming transfer deadlines. */
    rules?: HolidayRuleSetResponse | null;
    actions?: ReactNode;
}) {
    const asOf = balance.asOf ?? "";
    const dayLength = balance.dayLengthHours ?? 0;
    const periods = [...(balance.periods ?? [])].sort(
        (a, b) =>
            (a.account ?? "").localeCompare(b.account ?? "") ||
            (b.earningFrom ?? "").localeCompare(a.earningFrom ?? ""),
    );

    return (
        <Card title={`Holiday balance (as of ${formatDate(balance.asOf)})`} actions={actions}>
            <div className="mb-2 grid gap-4 sm:grid-cols-2">
                <Stat label="Weeks 1–5" days={balance.weeks1To5?.availableDays} hours={balance.weeks1To5?.availableHours} />
                <Stat label="Week 6" days={balance.week6?.availableDays} hours={balance.week6?.availableHours} />
            </div>
            <p className="mb-6 text-xs text-white/50">
                Hours use the day length of the schedule on that date ({formatHours(dayLength)} per day), so the number of
                days stays the same when the schedule changes. Only approved holiday is deducted. Pending requests are not.
            </p>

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
                        {periods.map((p, i) => {
                            const flags = periodFlags(p, asOf, rules);
                            const remainingHours = p.remainingHours ?? 0;
                            return (
                                <tr
                                    key={i}
                                    className={cx(
                                        "border-b border-line/60 last:border-0",
                                        p.expired && remainingHours <= 0 && "opacity-50",
                                    )}
                                >
                                    <td className="py-2 pr-4">{accountLabel(p.account)}</td>
                                    <td className="py-2 pr-4 tabular-nums">{formatDate(p.earningFrom)} – {formatDate(p.earningTo)}</td>
                                    <td className="py-2 pr-4 tabular-nums">{formatDate(p.usableFrom)} – {formatDate(p.usableTo)}</td>
                                    <td className="py-2 pr-4 text-right tabular-nums">{formatHours((p.earnedDays ?? 0) * dayLength)}</td>
                                    <td className="py-2 pr-4 text-right tabular-nums">{formatHours((p.usedDays ?? 0) * dayLength)}</td>
                                    <td className="py-2 pr-4 text-right tabular-nums">
                                        <div className={cx("font-semibold", remainingHours < 0 && "text-danger")}>
                                            {formatHours(remainingHours)}
                                        </div>
                                        <div className="text-xs text-white/50">{formatDays(p.remainingDays)}</div>
                                    </td>
                                    <td className="py-2">
                                        <div className="flex flex-wrap gap-1">
                                            {flags.map(f => (
                                                <Badge key={f.label} tone={f.tone}>{f.label}</Badge>
                                            ))}
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                        </tbody>
                    </table>
                </div>
            )}
        </Card>
    );
}