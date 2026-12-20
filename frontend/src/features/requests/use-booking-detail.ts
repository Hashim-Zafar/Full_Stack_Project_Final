import { useCallback } from "react";
import { useResource } from "../../hooks/use-resource";
import { useAction } from "../../hooks/use-action";
import type { Booking, Dispute, Payment, Quotation } from "../../types";

/** Loads a booking with its quotations, disputes and (once paid) payment, plus a shared action runner. */
export function useBookingDetail(id: string) {
  const path = `/requests/${id}`;
  const booking = useResource<Booking>(path);
  const quotes = useResource<Quotation[]>(`${path}/quotations`);
  const disputes = useResource<Dispute[]>(`${path}/disputes`);
  const status = booking.data?.status;
  const payment = useResource<Payment>(status === "SETTLED" || status === "DISPUTED" ? `${path}/payments` : null);

  const reload = useCallback(() => {
    booking.reload();
    quotes.reload();
    disputes.reload();
    payment.reload();
  }, [booking, quotes, disputes, payment]);

  const action = useAction({ onSuccess: reload, onConflict: reload });
  /** Runs a request sub-path (e.g. "/cancel") and reports success. */
  const act = async (suffix: string, body?: unknown, method = "POST", message = "") => !!(await action.run(path + suffix, method, body, message));

  return { path, booking, quotes, disputes, payment, reload, action, act };
}

export type BookingDetailState = ReturnType<typeof useBookingDetail>;
