import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/api/client";
import type { EmployeeResponse, HolidayBalanceResponse } from "@/api/Api";
import { getErrorMessage } from "@/api/errors";
import { Alert, Badge, Card, PageHeader, cx } from "@/components/ui";
import { EmployeeStatusBadge } from "@/components/EmployeeStatusBadge";
import { employmentTypeLabel, formatDate, formatHours } from "@/lib/format";
import { hasExpiringHoliday, WARN_WITHIN_DAYS } from "@/lib/holidayRules";

function HoursCell({ hours, loading }: { hours?: number; loading: boolean }) {
    if (hours == null) return <span className="text-white/40">{loading ? "…" : "—"}</span>;
    return <span className={cx("font-semibold", hours < 0 && "text-danger")}>{formatHours(hours)}</span>;
}

export default function AccountantEmployeesPage() {
    const [employees, setEmployees] = useState<EmployeeResponse[]>([]);
    const [balances, setBalances] = useState<Record<string, HolidayBalanceResponse>>({});
    const [includeFormer, setIncludeFormer] = useState(false);
    const [loading, setLoading] = useState(true);
    const [loadingBalances, setLoadingBalances] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setError("");

        api.api
            .employeeList({ includeFormer })
            .then(async res => {
                if (cancelled) return;
                setEmployees(res.data);
                setLoading(false);

                // Balances are loaded one per employee. A failing one (e.g. no rule set yet) just shows "—".
                setLoadingBalances(true);
                const results = await Promise.allSettled(
                    res.data.map(e => api.api.holidayRequestBalanceEmployeeDetail(e.id!)),
                );
                if (cancelled) return;
                const next: Record<string, HolidayBalanceResponse> = {};
                results.forEach((r, i) => {
                    if (r.status === "fulfilled") next[res.data[i].id!] = r.value.data;
                });
                setBalances(next);
                setLoadingBalances(false);
            })
            .catch(async err => {
                if (cancelled) return;
                setError(await getErrorMessage(err));
                setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [includeFormer]);

    const sorted = [...employees].sort((a, b) => (a.name ?? "").localeCompare(b.name ?? ""));

    return (
        <>
            <PageHeader title="Employees" description="Holiday balances in hours, request history and work schedules." />

            <div className="mb-4">
                <Alert>{error}</Alert>
            </div>

            <Card>
                <div className="mb-4 flex items-center justify-between gap-4">
                    <label className="flex items-center gap-2 text-sm text-white/70">
                        <input
                            type="checkbox"
                            checked={includeFormer}
                            onChange={e => setIncludeFormer(e.target.checked)}
                            className="size-4 accent-brand-hover"
                        />
                        Show former employees
                    </label>
                    <span className="text-sm text-white/50">{sorted.length} shown</span>
                </div>

                {loading && sorted.length === 0 ? (
                    <p className="py-6 text-sm text-white/60">Loading employees…</p>
                ) : sorted.length === 0 ? (
                    <p className="py-6 text-sm text-white/60">No employees found.</p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                            <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-brand-hover">
                                <th className="py-2 pr-4 font-semibold">Name</th>
                                <th className="py-2 pr-4 font-semibold">Email</th>
                                <th className="py-2 pr-4 font-semibold">Type</th>
                                <th className="py-2 pr-4 font-semibold">Start</th>
                                <th className="py-2 pr-4 text-right font-semibold">Weeks 1–5</th>
                                <th className="py-2 pr-4 text-right font-semibold">Week 6</th>
                                <th className="py-2 font-semibold">Status</th>
                            </tr>
                            </thead>
                            <tbody>
                            {sorted.map(e => {
                                const balance = balances[e.id!];
                                return (
                                    <tr key={e.id} className="border-b border-line/60 last:border-0 hover:bg-white/5">
                                        <td className="py-3 pr-4">
                                            <Link to={`/accountant/employees/${e.id}`} className="font-semibold text-brand hover:underline">
                                                {e.name}
                                            </Link>
                                        </td>
                                        <td className="py-3 pr-4 text-white/80">{e.email}</td>
                                        <td className="py-3 pr-4">{employmentTypeLabel(e.employmentType)}</td>
                                        <td className="py-3 pr-4 tabular-nums">{formatDate(e.startDate)}</td>
                                        <td className="py-3 pr-4 text-right tabular-nums">
                                            <HoursCell hours={balance?.weeks1To5?.availableHours} loading={loadingBalances} />
                                        </td>
                                        <td className="py-3 pr-4 text-right tabular-nums">
                                            <HoursCell hours={balance?.week6?.availableHours} loading={loadingBalances} />
                                        </td>
                                        <td className="py-3">
                                            <div className="flex flex-wrap gap-1">
                                                <EmployeeStatusBadge employee={e} />
                                                {balance && hasExpiringHoliday(balance) && (
                                                    <Badge tone="danger">Holiday expires within {WARN_WITHIN_DAYS} days</Badge>
                                                )}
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
        </>
    );
}