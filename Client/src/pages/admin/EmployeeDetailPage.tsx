import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "@/api/client";
import type { EmployeeResponse, WorkScheduleResponse } from "@/api/Api";
import { getErrorMessage } from "@/api/errors";
import { Alert, PageHeader } from "@/components/ui";
import { EmployeeStatusBadge } from "@/components/EmployeeStatusBadge";
import { employmentTypeLabel, formatDate } from "@/lib/format";
import { EmployeeSchedulesCard } from "@/components/EmployeeSchedulesCard";
import { EmployeeDetailsCard } from "./employee/EmployeeDetailsCard";
import { ResetPasswordCard } from "./employee/ResetPasswordCard";
import { EndEmploymentCard } from "./employee/EndEmploymentCard";

export default function EmployeeDetailPage() {
    const { id = "" } = useParams();

    const [employee, setEmployee] = useState<EmployeeResponse | null>(null);
    const [schedules, setSchedules] = useState<WorkScheduleResponse[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Loads the employee and their schedules. Also passed to the cards, so they can refresh after a change.
    const load = useCallback(async () => {
        try {
            const [employeeRes, schedulesRes] = await Promise.all([
                api.api.employeeDetail(id),
                api.api.workScheduleEmployeeDetail(id),
            ]);
            setEmployee(employeeRes.data);
            setSchedules(schedulesRes.data);
            setError("");
        } catch (err) {
            setError(await getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        load();
    }, [load]);

    const backLink = (
        <Link to="/admin/employees" className="mb-4 inline-block text-sm text-white/60 hover:text-white">
            ← Back to employees
        </Link>
    );

    if (loading) {
        return (
            <>
                {backLink}
                <p className="text-sm text-white/60">Loading employee…</p>
            </>
        );
    }

    if (!employee) {
        return (
            <>
                {backLink}
                <Alert>{error || "Employee not found."}</Alert>
            </>
        );
    }

    const description = [
        employee.email,
        employmentTypeLabel(employee.employmentType),
        `started ${formatDate(employee.startDate)}`,
        employee.endDate && `end date ${formatDate(employee.endDate)}`,
    ]
        .filter(Boolean)
        .join(" · ");

    return (
        <>
            {backLink}
            <PageHeader
                title={employee.name ?? "Employee"}
                description={description}
                actions={<EmployeeStatusBadge employee={employee} />}
            />

            <div className="mb-4">
                <Alert>{error}</Alert>
            </div>

            <div className="grid items-start gap-6 lg:grid-cols-3">
                <div className="lg:col-span-2">
                    <EmployeeSchedulesCard employee={employee} schedules={schedules} onChanged={load} />
                </div>
                <div className="space-y-6">
                    <EmployeeDetailsCard employee={employee} onChanged={load} />
                    <ResetPasswordCard employeeId={employee.id!} />
                    <EndEmploymentCard employee={employee} onChanged={load} />
                </div>
            </div>
        </>
    );
}