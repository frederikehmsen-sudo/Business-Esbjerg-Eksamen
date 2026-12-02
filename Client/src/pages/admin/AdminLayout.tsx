import AppLayout, { type NavTab } from "@/components/AppLayout";

const tabs: NavTab[] = [
    { to: "/admin/employees", label: "Employees" },
    { to: "/admin/rules", label: "Holiday rules" },
    { to: "/admin/calendar", label: "Calendar" },
];

export default function AdminLayout() {
    return <AppLayout roleLabel="Admin" tabs={tabs} />;
}