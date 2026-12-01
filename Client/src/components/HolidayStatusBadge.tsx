import { Badge } from "@/components/ui";
import { statusLabel } from "@/lib/format";

export function HolidayStatusBadge({ status }: { status?: string | null }) {
    const tone = status === "Approved" ? "success" : status === "Declined" ? "danger" : "muted";
    return <Badge tone={tone}>{statusLabel(status)}</Badge>;
}