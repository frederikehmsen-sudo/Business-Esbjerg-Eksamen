import AppLayout, { type NavTab } from "@/components/AppLayout";

const tabs: NavTab[] = [
    { to: "/employee/holiday", label: "My holiday" },
    { to: "/employee/request", label: "Request holiday" },
    { to: "/employee/transfer", label: "Transfer" },
    { to: "/employee/calendar", label: "Calendar" },
];

export default function EmployeeLayout() {
    return <AppLayout roleLabel="Employee" tabs={tabs} />;
}