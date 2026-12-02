import { useState } from "react";
import { Button, cx, fieldClass } from "@/components/ui";

export type Decision = "approve" | "decline";

export function DecisionControls({
                                     onDecide,
                                     approveLabel = "Approve",
                                     declineLabel = "Decline",
                                 }: {
    onDecide: (decision: Decision, note: string) => Promise<void>;
    approveLabel?: string;
    declineLabel?: string;
}) {
    const [note, setNote] = useState("");
    const [busy, setBusy] = useState<Decision | null>(null);

    async function decide(decision: Decision) {
        setBusy(decision);
        try {
            await onDecide(decision, note.trim());
        } finally {
            setBusy(null);
        }
    }

    return (
        <div className="flex items-center gap-2">
            <input
                aria-label="Note (optional)"
                placeholder="Note (optional)"
                value={note}
                onChange={e => setNote(e.target.value)}
                disabled={busy !== null}
                className={cx(fieldClass, "w-44 py-1 text-xs")}
            />
            <Button size="sm" onClick={() => decide("approve")} disabled={busy !== null}>
                {busy === "approve" ? "Saving…" : approveLabel}
            </Button>
            <Button size="sm" variant="danger" onClick={() => decide("decline")} disabled={busy !== null}>
                {busy === "decline" ? "Saving…" : declineLabel}
            </Button>
        </div>
    );
}