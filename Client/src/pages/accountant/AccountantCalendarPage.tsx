import { useEffect, useState } from "react";
import { api } from "@/api/client";
import type { EmployeeResponse } from "@/api/Api";
import { getErrorMessage } from "@/api/errors";
import { Alert, PageHeader } from "@/components/ui";
import { HolidayCalendar } from "@/components/HolidayCalendar";

export default function AccountantCalendarPage() {
    const [employees, setEmployees] = useState<EmployeeResponse[] | undefined>(undefined);
    const [error, setError] = useState("");

    useEffect(() => {
        let cancelled = false;
        // Include former employees: the calendar itself filters by who was employed in the month shown.
        api.api
            .employeeList({ includeFormer: true })
            .then(res => {
                if (!cancelled) setEmployees(res.data);
            })
            .catch(async err => {
                if (!cancelled) setError(await getErrorMessage(err));
            });
        return () => {
            cancelled = true;
        };
    }, []);

    return (
        <>
            <PageHeader
                title="Calendar"
                description="Everyone's planned holiday, and how many are away or present each day. Pending requests are included, so you can spot overlaps before approving."
            />
            <div className="mb-4">
                <Alert>{error}</Alert>
            </div>
            <HolidayCalendar employeeLink={id => `/accountant/employees/${id}`} employees={employees} />
        </>
    );
}