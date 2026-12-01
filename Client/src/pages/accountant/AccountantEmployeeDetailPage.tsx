import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "@/api/client";
import type {
    EmployeeResponse,
    HolidayBalanceResponse,
    HolidayRequestResponse,
    HolidayTransferResponse,
    WorkScheduleResponse,
} from "@/api/Api";
import { getErrorMessage } from "@/api/errors";
import { Alert, Card, PageHeader } from "@/components/ui";
import { EmployeeStatusBadge } from "@/components/EmployeeStatusBadge";
import { EmployeeSchedulesCard } from "@/components/EmployeeSchedulesCard";
import { HolidayBalanceCard } from "@/components/HolidayBalanceCard";
import { HolidayRequestsTable } from "@/components/HolidayRequestsTable";
import { HolidayTransfersTable } from "@/components/HolidayTransfersTable";
import { employmentTypeLabel, formatDate } from "@/lib/format";

export default function AccountantEmployeeDetailPage() {
    const { id = "" } = useParams();

    const [employee, setEmployee] = useState<EmployeeResponse | null>(null);
    const [schedules, setSchedules] = useState<WorkScheduleResponse[]>([]);
    const [balance, setBalance] = useState<HolidayBalanceResponse | null>(null);
    const [requests, setRequests] = useState<HolidayRequestResponse[]>([]);
    const [transfers, setTransfers] = useState<HolidayTransferResponse[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Also passed to the schedule card: a new schedule changes the balance, so we reload everything.
    const load = useCallback(async () => {
        try {
            const [employeeRes, schedulesRes, balanceRes, requestsRes, transfersRes] = await Promise.all([
                api.api.employeeDetail(id),
                api.api.workScheduleEmployeeDetail(id),
                api.api.holidayRequestBalanceEmployeeDetail(id),
                api.api.holidayRequestEmployeeDetail(id),
                api.api.holidayTransferEmployeeDetail(id),
            ]);
            setEmployee(employeeRes.data);
            setSchedules(schedulesRes.data);
            setBalance(balanceRes.data);
            setRequests(requestsRes.data);
            setTransfers(transfersRes.data);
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
        <Link to="/accountant/employees" className="mb-4 inline-block text-sm text-white/60 hover:text-white">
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

            <div className="space-y-6">
                {balance && <HolidayBalanceCard balance={balance} />}

                <Card title="Holiday requests">
                    <HolidayRequestsTable requests={requests} />
                </Card>

                <Card title="Transfer requests">
                    <HolidayTransfersTable transfers={transfers} />
                </Card>

                <EmployeeSchedulesCard employee={employee} schedules={schedules} onChanged={load} />
            </div>
        </>
    );
}