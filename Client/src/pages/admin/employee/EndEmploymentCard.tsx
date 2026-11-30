import { useState } from "react";
import { api } from "@/api/client";
import type { EmployeeResponse } from "@/api/Api";
import { getErrorMessage } from "@/api/errors";
import { Alert, Button, Card, Input } from "@/components/ui";
import { formatDate, todayIso } from "@/lib/format";

export function EndEmploymentCard({
                                      employee,
                                      onChanged,
                                  }: {
    employee: EmployeeResponse;
    onChanged: () => Promise<void>;
}) {
    const [endDate, setEndDate] = useState(todayIso());
    const [confirming, setConfirming] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    if (employee.endDate) {
        return (
            <Card title="Employment">
                <p className="text-sm text-white/70">
                    Employment ends on <span className="font-semibold text-brand">{formatDate(employee.endDate)}</span>.
                </p>
            </Card>
        );
    }

    async function endEmployment() {
        if (saving) return;
        setSaving(true);
        setError("");
        try {
            await api.api.employeeDelete(employee.id!, { endDate });
            await onChanged();
        } catch (err) {
            setError(await getErrorMessage(err));
            setConfirming(false);
        } finally {
            setSaving(false);
        }
    }

    return (
        <Card title="End employment">
            <div className="space-y-4">
                <Input
                    label="End date"
                    type="date"
                    min={employee.startDate}
                    value={endDate}
                    onChange={e => {
                        setEndDate(e.target.value);
                        setConfirming(false);
                    }}
                    disabled={saving}
                    required
                />
                <Alert>{error}</Alert>

                {confirming ? (
                    <div className="space-y-3 rounded-lg border border-danger/40 bg-danger/10 p-4">
                        <p className="text-sm text-danger">
                            End {employee.name}'s employment on {formatDate(endDate)}? They can't log in after that
                            date, and no new schedules can be added. This can't be undone.
                        </p>
                        <div className="flex justify-end gap-2">
                            <Button variant="secondary" onClick={() => setConfirming(false)} disabled={saving}>
                                Cancel
                            </Button>
                            <Button variant="danger" onClick={endEmployment} disabled={saving || !endDate}>
                                {saving ? "Ending…" : "Yes, end employment"}
                            </Button>
                        </div>
                    </div>
                ) : (
                    <div className="flex justify-end">
                        <Button variant="danger" onClick={() => setConfirming(true)} disabled={!endDate}>
                            End employment
                        </Button>
                    </div>
                )}
            </div>
        </Card>
    );
}