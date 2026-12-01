import { PageHeader } from "@/components/ui";
import { HolidayCalendar } from "@/components/HolidayCalendar";

export default function AccountantCalendarPage() {
    return (
        <>
            <PageHeader
                title="Calendar"
                description="Everyone's planned holiday. Pending requests are included, so you can spot overlaps before approving."
            />
            <HolidayCalendar employeeLink={id => `/accountant/employees/${id}`} />
        </>
    );
}