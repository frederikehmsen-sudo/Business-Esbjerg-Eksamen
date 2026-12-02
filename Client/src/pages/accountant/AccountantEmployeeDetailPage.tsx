import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "@/api/client";
import type {
    EmployeeResponse,
    HolidayBalanceResponse,
    HolidayRequestResponse,
    HolidayRuleSetResponse,
    HolidayTransferResponse,
    WorkScheduleResponse,
} from "@/api/Api";
import { getErrorMessage } from "@/api/errors";
import { Alert, Button, Card, PageHeader, fieldClass, cx } from "@/components/ui";
import { EmployeeStatusBadge } from "@/components/EmployeeStatusBadge";
import { EmployeeSchedulesCard } from "@/components/EmployeeSchedulesCard";
import { HolidayBalanceCard } from "@/components/HolidayBalanceCard";
import { HolidayRequestsTable } from "@/components/HolidayRequestsTable";
import { HolidayTransfersTable } from "@/components/HolidayTransfersTable";
import { employmentTypeLabel, formatDate, todayIso } from "@/lib/format";

export default function AccountantEmployeeDetailPage() {
    const { id = "" } = useParams();
    const today = todayIso();

    const [employee, setEmployee] = useState<EmployeeResponse | null>(null);
    const [schedules, setSchedules] = useState<WorkScheduleResponse[]>([]);
    const [balance, setBalance] = useState<HolidayBalanceResponse | null>(null);
    const [requests, setRequests] = useState<HolidayRequestResponse[]>([]);
    const [transfers, setTransfers] = useState<HolidayTransferResponse[]>([]);
    const [rules, setRules] = useState<HolidayRuleSetResponse | null>(null);
    const [asOf, setAsOf] = useState(today);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [balanceError, setBalanceError] = useState("");

    // Everything except the balance. Also passed to the schedule card: a new schedule changes the balance too.
    const load = useCallback(async () => {
        try {
            const [employeeRes, schedulesRes, requestsRes, transfersRes, ruleSet] = await Promise.all([
                api.api.employeeDetail(id),
                api.api.workScheduleEmployeeDetail(id),
                api.api.holidayRequestEmployeeDetail(id),
                api.api.holidayTransferEmployeeDetail(id),
                // Only used to flag transfer deadlines, so a missing rule set must not break the page.
                api.api.holidayRuleSetInForceList({ date: todayIso() }).then(r => r.data).catch(() => null),
            ]);
            setEmployee(employeeRes.data);
            setSchedules(schedulesRes.data);
            setRequests(requestsRes.data);
            setTransfers(transfersRes.data);
            setRules(ruleSet);
            setError("");
        } catch (err) {
            setError(await getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, [id]);

    // The balance on the chosen date ("what will be left / earned by then?").
    const loadBalance = useCallback(async () => {
        try {
            const res = await api.api.holidayRequestBalanceEmployeeDetail(id, { date: asOf });
            setBalance(res.data);
            setBalanceError("");
        } catch (err) {
            setBalanceError(await getErrorMessage(err));
        }
    }, [id, asOf]);

    useEffect(() => {
        load();
    }, [load]);

    useEffect(() => {
        loadBalance();
    }, [loadBalance]);

    const reloadAll = useCallback(async () => {
        await Promise.all([load(), loadBalance()]);
    }, [load, loadBalance]);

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

    const datePicker = (
        <div className="flex items-center gap-2">
            <label htmlFor="balance-as-of" className="text-sm text-white/70">
                As of
            </label>
            <input
                id="balance-as-of"
                type="date"
                value={asOf}
                min={employee.startDate}
                onChange={e => e.target.value && setAsOf(e.target.value)}
                className={cx(fieldClass, "w-40 py-1")}
            />
            {asOf !== today && (
                <Button variant="secondary" size="sm" onClick={() => setAsOf(today)}>
                    Today
                </Button>
            )}
        </div>
    );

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
                {balance ? (
                    <HolidayBalanceCard balance={balance} rules={rules} actions={datePicker} />
                ) : (
                    <Card title="Holiday balance" actions={datePicker}>
                        {balanceError ? (
                            <Alert>{balanceError}</Alert>
                        ) : (
                            <p className="text-sm text-white/60">Loading balance…</p>
                        )}
                    </Card>
                )}
                {balance && balanceError && <Alert>{balanceError}</Alert>}

                <Card title="Holiday requests">
                    <HolidayRequestsTable requests={requests} />
                </Card>

                <Card title="Transfer requests">
                    <HolidayTransfersTable transfers={transfers} rules={rules} />
                </Card>

                <EmployeeSchedulesCard
                    employee={employee}
                    schedules={schedules}
                    requests={requests}
                    onChanged={reloadAll}
                />
            </div>
        </>
    );
}