import { PageHeader } from "@/components/ui";
import { HolidayCalendar } from "@/components/HolidayCalendar";

export default function EmployeeCalendarPage() {
    return (
        <>
            <PageHeader
                title="Calendar"
                description="Your own and your colleagues' planned holiday, and how many are away each day."
            />
            {/* No employee list here: employees can't call the employee endpoint, so only people with holiday get a row. */}
            <HolidayCalendar />
        </>
    );
}