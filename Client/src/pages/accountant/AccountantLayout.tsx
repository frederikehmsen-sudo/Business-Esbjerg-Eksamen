import AppLayout, { type NavTab } from "@/components/AppLayout";

const tabs: NavTab[] = [
    { to: "/accountant/requests", label: "Requests" },
    { to: "/accountant/employees", label: "Employees" },
    { to: "/accountant/calendar", label: "Calendar" },
];

export default function AccountantLayout() {
    return <AppLayout roleLabel="Accountant" tabs={tabs} />;
}