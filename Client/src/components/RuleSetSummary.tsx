import type { HolidayRuleSetResponse } from "@/api/Api";
import { Badge } from "@/components/ui";
import { formatRuleValue, requestUnitLabel, ruleGroups, type RuleSetStatus } from "@/lib/holidayRules";

export function RuleStatusBadge({ status }: { status: RuleSetStatus }) {
    return <Badge tone={status === "In force" ? "success" : "muted"}>{status}</Badge>;
}

export function RuleSetSummary({ ruleSet }: { ruleSet: HolidayRuleSetResponse }) {
    return (
        <div className="space-y-6">
            {ruleGroups.map(group => {
                const switchedOff = group.toggle && !ruleSet[group.toggle];
                return (
                    <section key={group.title}>
                        <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-brand-hover">{group.title}</h3>
                        {switchedOff ? (
                            <p className="text-sm text-white/60">Not used in this rule set.</p>
                        ) : (
                            <dl className="grid gap-x-8 text-sm sm:grid-cols-2">
                                {group.fields.map(field => (
                                    <div key={field.key} className="flex justify-between gap-4 border-b border-line/60 py-2">
                                        <dt className="text-white/60">{field.label}</dt>
                                        <dd className="font-semibold tabular-nums">
                                            {formatRuleValue(field, ruleSet[field.key])}
                                        </dd>
                                    </div>
                                ))}
                            </dl>
                        )}
                    </section>
                );
            })}

            <section>
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-brand-hover">Requests</h3>
                <div className="flex justify-between gap-4 border-b border-line/60 py-2 text-sm sm:w-1/2 sm:pr-4">
                    <span className="text-white/60">Requested in</span>
                    <span className="font-semibold">{requestUnitLabel(ruleSet.requestUnit)}</span>
                </div>
            </section>
        </div>
    );
}