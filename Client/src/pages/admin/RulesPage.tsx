import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { api } from "@/api/client";
import type { HolidayRuleSetResponse } from "@/api/Api";
import { getErrorMessage } from "@/api/errors";
import { Alert, Button, Card, PageHeader, cx } from "@/components/ui";
import { RuleSetSummary, RuleStatusBadge } from "@/components/RuleSetSummary";
import { withStatus } from "@/lib/holidayRules";
import { formatDate, todayIso } from "@/lib/format";

export default function RulesPage() {
    const navigate = useNavigate();
    const location = useLocation();
    const createdName = (location.state as { created?: string } | null)?.created;

    const [ruleSets, setRuleSets] = useState<HolidayRuleSetResponse[]>([]);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let cancelled = false;
        api.api
            .holidayRuleSetList()
            .then(res => {
                if (!cancelled) setRuleSets(res.data);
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

    const rows = withStatus(ruleSets, todayIso());
    const selected =
        rows.find(r => r.ruleSet.id === selectedId) ?? rows.find(r => r.status === "In force") ?? rows[0];

    return (
        <>
            <PageHeader
                title="Holiday rules"
                description="Rule sets can't be edited. To change the rules, create a new rule set from a future date. Earlier periods keep the rules that applied then."
                actions={<Button onClick={() => navigate("/admin/rules/new")}>New rule set</Button>}
            />

            <div className="mb-4 space-y-3">
                {createdName && <Alert kind="success">"{createdName}" was created.</Alert>}
                <Alert>{error}</Alert>
            </div>

            {loading ? (
                <p className="text-sm text-white/60">Loading rule sets…</p>
            ) : rows.length === 0 ? (
                <Card>
                    <p className="text-sm text-white/60">No rule sets yet.</p>
                </Card>
            ) : (
                <div className="grid items-start gap-6 lg:grid-cols-5">
                    <Card title="History" className="lg:col-span-2">
                        <table className="w-full text-sm">
                            <thead>
                            <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-brand-hover">
                                <th className="py-2 pr-3 font-semibold">Name</th>
                                <th className="py-2 pr-3 font-semibold">From</th>
                                <th className="py-2 font-semibold">Status</th>
                            </tr>
                            </thead>
                            <tbody>
                            {rows.map(({ ruleSet, status }) => {
                                const isSelected = ruleSet.id === selected?.ruleSet.id;
                                return (
                                    <tr
                                        key={ruleSet.id}
                                        className={cx("border-b border-line/60 last:border-0", isSelected && "bg-white/5")}
                                    >
                                        <td className="py-2 pr-3">
                                            <button
                                                type="button"
                                                onClick={() => setSelectedId(ruleSet.id ?? null)}
                                                className="cursor-pointer text-left font-semibold text-brand hover:underline"
                                            >
                                                {ruleSet.name}
                                            </button>
                                        </td>
                                        <td className="py-2 pr-3 tabular-nums">{formatDate(ruleSet.effectiveFrom)}</td>
                                        <td className="py-2">
                                            <RuleStatusBadge status={status} />
                                        </td>
                                    </tr>
                                );
                            })}
                            </tbody>
                        </table>
                    </Card>

                    {selected && (
                        <Card
                            title={selected.ruleSet.name ?? "Rule set"}
                            actions={<RuleStatusBadge status={selected.status} />}
                            className="lg:col-span-3"
                        >
                            <p className="mb-6 text-sm text-white/60">
                                Effective from {formatDate(selected.ruleSet.effectiveFrom)} · created{" "}
                                {formatDate(selected.ruleSet.createdAt?.slice(0, 10))}
                            </p>
                            <RuleSetSummary ruleSet={selected.ruleSet} />
                        </Card>
                    )}
                </div>
            )}
        </>
    );
}