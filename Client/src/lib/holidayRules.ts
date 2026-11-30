import { RequestUnit, type CreateHolidayRuleSetRequest, type HolidayRuleSetResponse } from "@/api/Api";

export const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
];

/** Only the number fields of a rule set (months, days, hours). */
type NumericKey = {
    [K in keyof CreateHolidayRuleSetRequest]-?: NonNullable<CreateHolidayRuleSetRequest[K]> extends number ? K : never;
}[keyof CreateHolidayRuleSetRequest];

export type RuleField = {
    key: NumericKey;
    label: string;
    kind: "month" | "number";
    unit?: string;
    min?: number;
    max?: number;
    step?: number;
};

export type RuleGroup = {
    title: string;
    toggle?: "week6Enabled"; // the group can be switched off
    fields: RuleField[];
};

/** Every field in a rule set, described once. Used by both the summary and the form. */
export const ruleGroups: RuleGroup[] = [
    {
        title: "Weeks 1–5 (Holiday Act)",
        fields: [
            { key: "weeks1To5DaysEarnedPerMonth", label: "Earned per month", kind: "number", unit: "days", min: 0.01, max: 10, step: 0.01 },
            { key: "weeks1To5EarningStartMonth", label: "Earning period starts in", kind: "month" },
            { key: "weeks1To5EarningLengthMonths", label: "Earning period length", kind: "number", unit: "months", min: 1, max: 36 },
            { key: "weeks1To5UsageStartsMonthsAfterEarningStart", label: "Usage starts after earning start", kind: "number", unit: "months", min: 0, max: 36 },
            { key: "weeks1To5UsageLengthMonths", label: "Usage period length", kind: "number", unit: "months", min: 1, max: 36 },
        ],
    },
    {
        title: "Week 6 (KL agreement)",
        toggle: "week6Enabled",
        fields: [
            { key: "week6HoursEarnedPerMonth", label: "Earned per month", kind: "number", unit: "hours", min: 0, max: 40, step: 0.001 },
            { key: "week6EarningStartMonth", label: "Earning period starts in", kind: "month" },
            { key: "week6EarningLengthMonths", label: "Earning period length", kind: "number", unit: "months", min: 1, max: 36 },
            { key: "week6UsageStartsMonthsAfterEarningStart", label: "Usage starts after earning start", kind: "number", unit: "months", min: 0, max: 36 },
            { key: "week6UsageLengthMonths", label: "Usage period length", kind: "number", unit: "months", min: 1, max: 36 },
        ],
    },
    {
        title: "Main holiday",
        fields: [
            { key: "mainHolidayDays", label: "Days in a row", kind: "number", unit: "days", min: 1, max: 30 },
            { key: "mainHolidayWindowStartMonth", label: "Window starts in", kind: "month" },
            { key: "mainHolidayWindowEndMonth", label: "Window ends in", kind: "month" },
        ],
    },
    {
        title: "Notice",
        fields: [
            { key: "noticeMainHolidayMonths", label: "Main holiday", kind: "number", unit: "months", min: 0, max: 12 },
            { key: "noticeOtherHolidayMonths", label: "Other holiday", kind: "number", unit: "months", min: 0, max: 12 },
        ],
    },
    {
        title: "Transfer to next period",
        fields: [
            { key: "maxTransferDays", label: "Max days transferred", kind: "number", unit: "days", min: 0, max: 30 },
            { key: "weeks1To5TransferDeadlineMonth", label: "Weeks 1–5 deadline", kind: "month" },
            { key: "week6TransferDeadlineMonth", label: "Week 6 deadline", kind: "month" },
        ],
    },
    {
        title: "Holiday debt",
        fields: [
            { key: "maxHolidayDebtDays", label: "Max debt", kind: "number", unit: "days", min: 0, max: 30 },
            { key: "debtClearedByMonth", label: "Must be cleared by end of", kind: "month" },
        ],
    },
];

export function formatRuleValue(field: RuleField, value?: number | null): string {
    if (value == null) return "—";
    if (field.kind === "month") return monthNames[value - 1] ?? String(value);
    return field.unit ? `${value} ${field.unit}` : String(value);
}

export function requestUnitLabel(unit?: string | null): string {
    return unit === RequestUnit.WholeDays ? "Whole days" : (unit ?? "—");
}

export type RuleSetStatus = "In force" | "Scheduled" | "Previous" | "Replaced";

/**
 * Gives each rule set a status. Mirrors the backend:
 * the newest effectiveFrom on or before today is in force, and on the same date the newest created wins.
 */
export function withStatus(ruleSets: HolidayRuleSetResponse[], today: string) {
    const sorted = [...ruleSets].sort(
        (a, b) =>
            (b.effectiveFrom ?? "").localeCompare(a.effectiveFrom ?? "") ||
            (b.createdAt ?? "").localeCompare(a.createdAt ?? ""),
    );

    const seenFutureDates = new Set<string>();
    let foundInForce = false;

    return sorted.map(ruleSet => {
        const from = ruleSet.effectiveFrom ?? "";
        let status: RuleSetStatus;

        if (from > today) {
            status = seenFutureDates.has(from) ? "Replaced" : "Scheduled";
            seenFutureDates.add(from);
        } else if (!foundInForce) {
            status = "In force";
            foundInForce = true;
        } else {
            status = "Previous";
        }
        return { ruleSet, status };
    });
}

/** Makes a new create-request from an existing rule set or a preset. */
export function toCreateRequest(
    source: HolidayRuleSetResponse | CreateHolidayRuleSetRequest,
    effectiveFrom: string,
): CreateHolidayRuleSetRequest {
    const request = {
        name: source.name ?? "",
        effectiveFrom,
        week6Enabled: source.week6Enabled ?? false,
        requestUnit: (source.requestUnit as RequestUnit) ?? RequestUnit.WholeDays,
    } as CreateHolidayRuleSetRequest;

    for (const group of ruleGroups) {
        for (const field of group.fields) {
            request[field.key] = source[field.key] ?? 0;
        }
    }
    return request;
}