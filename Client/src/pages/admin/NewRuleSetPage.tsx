import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "@/api/client";
import type { CreateHolidayRuleSetRequest, HolidayRuleSetResponse } from "@/api/Api";
import { getErrorMessage } from "@/api/errors";
import { Alert, Button, Card, Input, PageHeader, Select } from "@/components/ui";
import { monthNames, ruleGroups, toCreateRequest, withStatus, type RuleField } from "@/lib/holidayRules";
import { addDays, todayIso } from "@/lib/format";

type Source = { id: string; label: string; value: HolidayRuleSetResponse | CreateHolidayRuleSetRequest };

export default function NewRuleSetPage() {
    const navigate = useNavigate();
    const tomorrow = addDays(todayIso(), 1);

    const [sources, setSources] = useState<Source[]>([]);
    const [sourceId, setSourceId] = useState("");
    const [form, setForm] = useState<CreateHolidayRuleSetRequest | null>(null);
    const [loadError, setLoadError] = useState("");
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    // Load the rule set in force + the presets, and start from the rule set in force
    useEffect(() => {
        let cancelled = false;
        Promise.all([api.api.holidayRuleSetList(), api.api.holidayRuleSetPresetsList()])
            .then(([history, presets]) => {
                if (cancelled) return;
                const inForce = withStatus(history.data, todayIso()).find(r => r.status === "In force")?.ruleSet;
                const list: Source[] = [
                    ...(inForce ? [{ id: "current", label: `Rule set in force (${inForce.name})`, value: inForce }] : []),
                    ...presets.data.map((p, i) => ({ id: `preset-${i}`, label: `Preset: ${p.name}`, value: p })),
                ];
                setSources(list);
                if (list[0]) {
                    setSourceId(list[0].id);
                    setForm(toCreateRequest(list[0].value, tomorrow));
                }
            })
            .catch(async err => {
                if (!cancelled) setLoadError(await getErrorMessage(err));
            });
        return () => {
            cancelled = true;
        };
    }, []);

    function changeSource(id: string) {
        const source = sources.find(s => s.id === id);
        if (!source) return;
        setSourceId(id);
        setForm(prev => toCreateRequest(source.value, prev?.effectiveFrom ?? tomorrow));
    }

    function set<K extends keyof CreateHolidayRuleSetRequest>(key: K, value: CreateHolidayRuleSetRequest[K]) {
        setForm(prev => (prev ? { ...prev, [key]: value } : prev));
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!form || saving) return;

        setSaving(true);
        setError("");
        try {
            await api.api.holidayRuleSetCreate(form);
            navigate("/admin/rules", { state: { created: form.name } });
        } catch (err) {
            setError(await getErrorMessage(err));
            setSaving(false);
        }
    }

    function renderField(field: RuleField, disabled: boolean) {
        if (!form) return null;
        const value = form[field.key];

        if (field.kind === "month") {
            return (
                <Select
                    key={field.key}
                    label={field.label}
                    value={value ?? 1}
                    onChange={e => set(field.key, Number(e.target.value))}
                    disabled={disabled}
                >
                    {monthNames.map((name, i) => (
                        <option key={name} value={i + 1}>
                            {name}
                        </option>
                    ))}
                </Select>
            );
        }

        return (
            <Input
                key={field.key}
                label={field.unit ? `${field.label} (${field.unit})` : field.label}
                type="number"
                min={field.min}
                max={field.max}
                step={field.step ?? 1}
                value={value == null || Number.isNaN(value) ? "" : value}
                onChange={e => set(field.key, e.target.valueAsNumber)}
                disabled={disabled}
                required
            />
        );
    }

    const backLink = (
        <Link to="/admin/rules" className="mb-4 inline-block text-sm text-white/60 hover:text-white">
            ← Back to holiday rules
        </Link>
    );

    if (loadError) {
        return (
            <>
                {backLink}
                <Alert>{loadError}</Alert>
            </>
        );
    }

    if (!form) {
        return (
            <>
                {backLink}
                <p className="text-sm text-white/60">Loading…</p>
            </>
        );
    }

    return (
        <>
            {backLink}
            <PageHeader
                title="New rule set"
                description="Starts from an existing rule set or a preset. Change what's needed and choose when it takes effect."
            />

            <form onSubmit={handleSubmit} className="space-y-6">
                <Card title="General">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Select
                            label="Start from"
                            value={sourceId}
                            onChange={e => changeSource(e.target.value)}
                            disabled={saving}
                        >
                            {sources.map(s => (
                                <option key={s.id} value={s.id}>
                                    {s.label}
                                </option>
                            ))}
                        </Select>
                        <Input
                            label="Name"
                            minLength={3}
                            maxLength={100}
                            value={form.name}
                            onChange={e => set("name", e.target.value)}
                            disabled={saving}
                            required
                        />
                        <Input
                            label="Effective from"
                            type="date"
                            min={todayIso()}
                            hint="Today or later. The rule set in force until then is not changed."
                            value={form.effectiveFrom}
                            onChange={e => set("effectiveFrom", e.target.value)}
                            disabled={saving}
                            required
                        />
                    </div>
                </Card>

                {ruleGroups.map(group => {
                    const enabled = group.toggle ? !!form[group.toggle] : true;
                    return (
                        <Card
                            key={group.title}
                            title={group.title}
                            actions={
                                group.toggle && (
                                    <label className="flex items-center gap-2 text-sm text-white/70">
                                        <input
                                            type="checkbox"
                                            checked={enabled}
                                            onChange={e => set(group.toggle!, e.target.checked)}
                                            disabled={saving}
                                            className="size-4 accent-brand-hover"
                                        />
                                        Use week 6
                                    </label>
                                )
                            }
                        >
                            <div className="grid gap-4 sm:grid-cols-2">
                                {group.fields.map(field => renderField(field, saving || !enabled))}
                            </div>
                        </Card>
                    );
                })}

                <Alert>{error}</Alert>

                <div className="flex justify-end gap-2">
                    <Button variant="secondary" onClick={() => navigate("/admin/rules")} disabled={saving}>
                        Cancel
                    </Button>
                    <Button type="submit" disabled={saving}>
                        {saving ? "Creating…" : "Create rule set"}
                    </Button>
                </div>
            </form>
        </>
    );
}