import { useEffect, useState } from "react";
import { api } from "@/api/client";
import type { HolidayRequestEventResponse } from "@/api/Api";
import { getErrorMessage } from "@/api/errors";
import { Alert } from "@/components/ui";
import { HolidayStatusBadge } from "@/components/HolidayStatusBadge";
import { formatDateTime } from "@/lib/format";

export function StatusHistory({ kind, id }: { kind: "request" | "transfer"; id: string }) {
    const [events, setEvents] = useState<HolidayRequestEventResponse[] | null>(null);
    const [error, setError] = useState("");

    useEffect(() => {
        let cancelled = false;
        const call = kind === "request"
            ? api.api.holidayRequestHistoryList(id)
            : api.api.holidayTransferHistoryList(id);

        call
            .then(res => {
                if (!cancelled) setEvents(res.data);
            })
            .catch(async err => {
                if (!cancelled) setError(await getErrorMessage(err));
            });

        return () => {
            cancelled = true;
        };
    }, [kind, id]);

    if (error) return <Alert>{error}</Alert>;
    if (!events) return <p className="text-xs text-white/60">Loading history…</p>;

    return (
        <ol className="space-y-2">
            {events.map((e, i) => (
                <li key={i} className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                    <span className="tabular-nums text-white/50">{formatDateTime(e.changedAt)}</span>
                    <HolidayStatusBadge status={e.status} />
                    {e.note && <span className="text-white/80">"{e.note}"</span>}
                </li>
            ))}
        </ol>
    );
}