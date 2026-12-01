import { useEffect, useState, type FormEvent } from "react";
import { api } from "@/api/client";
import { EmploymentType, type EmployeeResponse } from "@/api/Api";
import { getErrorMessage } from "@/api/errors";
import { Alert, Button, Card, Input, Select } from "@/components/ui";
import { EmployeeSchedulesCard } from "@/components/EmployeeSchedulesCard";

export function EmployeeDetailsCard({
                                        employee,
                                        onChanged,
                                    }: {
    employee: EmployeeResponse;
    onChanged: () => Promise<void>;
}) {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [type, setType] = useState<EmploymentType>(EmploymentType.FullTime);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    // Fill the form whenever fresh data arrives from the server
    useEffect(() => {
        setName(employee.name ?? "");
        setEmail(employee.email ?? "");
        setType((employee.employmentType as EmploymentType) ?? EmploymentType.FullTime);
    }, [employee]);

    const unchanged = name === employee.name && email === employee.email && type === employee.employmentType;

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (saving) return;

        setSaving(true);
        setError("");
        setSuccess("");
        try {
            await api.api.employeeUpdate(employee.id!, { name, email, employmentType: type });
            setSuccess("Changes saved.");
            await onChanged();
        } catch (err) {
            setError(await getErrorMessage(err));
        } finally {
            setSaving(false);
        }
    }

    return (
        <Card title="Details">
            <form onSubmit={handleSubmit} className="space-y-4">
                <Input label="Name" value={name} onChange={e => setName(e.target.value)} disabled={saving} required />
                <Input
                    label="Email"
                    type="email"
                    hint="Also changes their username."
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    disabled={saving}
                    required
                />
                <Select
                    label="Employment type"
                    value={type}
                    onChange={e => setType(e.target.value as EmploymentType)}
                    disabled={saving}
                >
                    <option value={EmploymentType.FullTime}>Full time</option>
                    <option value={EmploymentType.PartTime}>Part time</option>
                </Select>
                <Alert>{error}</Alert>
                <Alert kind="success">{success}</Alert>
                <div className="flex justify-end">
                    <Button type="submit" disabled={saving || unchanged}>
                        {saving ? "Saving…" : "Save changes"}
                    </Button>
                </div>
            </form>
        </Card>
    );
}