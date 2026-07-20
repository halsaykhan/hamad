"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { approveBooking, rejectBooking } from "@/actions/bookings";
import { Button } from "@/components/ui/Button";

export function ApproveRejectActions({ bookingId }: { bookingId: string }) {
  const router = useRouter();
  const [pending, setPending] = useState<"approve" | "reject" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleApprove() {
    setPending("approve");
    setError(null);
    try {
      await approveBooking(bookingId);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not approve booking.");
    } finally {
      setPending(null);
    }
  }

  async function handleReject() {
    if (!confirm("Reject this booking? The payment authorization will be released.")) return;
    setPending("reject");
    setError(null);
    try {
      await rejectBooking(bookingId);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reject booking.");
    } finally {
      setPending(null);
    }
  }

  return (
    <div>
      <div className="flex gap-2">
        <Button onClick={handleApprove} disabled={pending !== null}>
          {pending === "approve" ? "Approving…" : "Approve"}
        </Button>
        <Button variant="danger" onClick={handleReject} disabled={pending !== null}>
          {pending === "reject" ? "Rejecting…" : "Reject"}
        </Button>
      </div>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
