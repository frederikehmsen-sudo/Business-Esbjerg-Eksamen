import { useState, type FormEvent } from "react";
import { api } from "@/api/client";
import { getErrorMessage } from "@/api/errors";
import { Alert, Button, Card, Input } from "@/components/ui";

export function ResetPasswordCard({ employeeId }: { employeeId: string }) {
    const [password, setPassword] = useState("");
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (saving) return;

        setSaving(true);
        setError("");
        setSuccess("");
        try {
            await api.api.employeeResetPasswordCreate(employeeId, { newPassword: password });
            setPassword("");
            setSuccess("Password was reset. Give the new password to the employee.");
        } catch (err) {
            setError(await getErrorMessage(err));
        } finally {
            setSaving(false);
        }
    }

    return (
        <Card title="Reset password">
            <form onSubmit={handleSubmit} className="space-y-4">
                <Input
                    label="New password"
                    type="password"
                    autoComplete="new-password"
                    hint="At least 8 characters."
                    minLength={8}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    disabled={saving}
                    required
                />
                <Alert>{error}</Alert>
                <Alert kind="success">{success}</Alert>
                <div className="flex justify-end">
                    <Button type="submit" variant="secondary" disabled={saving}>
                        {saving ? "Resetting…" : "Reset password"}
                    </Button>
                </div>
            </form>
        </Card>
    );
}