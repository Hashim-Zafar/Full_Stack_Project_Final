import { useState } from "react";
import { Download } from "lucide-react";
import { request, errorText } from "../../../api/client";
import { ErrorAlert } from "../../../components/ui";
export function ReceiptButton({ id }: { id: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function download() {
    setBusy(true);
    setError("");
    try {
      const response = await request("/customer/invoices/" + id);
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = "haazir-receipt-" + id + ".html";
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="receipt-action">
      <button
        className="btn ghost"
        disabled={busy}
        onClick={() => void download()}
      >
        <Download size={16} /> {busy ? "Downloading…" : "Receipt"}
      </button>
      <ErrorAlert message={error} />
    </div>
  );
}
