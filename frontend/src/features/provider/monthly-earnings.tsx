import { useEffect, useState } from "react";
import { api, errorText } from "../../api/client";
import { Bars } from "../../components/portal-ui";
import { Loading, ErrorBox } from "../../components/ui";
import type { ProviderAnalytics } from "../../types/portal";
import { money } from "../../utils/format";
export function MonthlyEarnings() {
  const [rows, setRows] = useState<{ label: string; value: number }[]>([]),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    const today = new Date(Date.now() + 5 * 3600000);
    const month = (offset: number) =>
      new Date(
        Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + offset, 1) -
          5 * 3600000,
      );
    Promise.all(
      Array.from({ length: 6 }, (_, i) => {
        const start = month(i - 5),
          end = month(i - 4);
        return api<ProviderAnalytics>(
          "/provider/analytics?" +
            new URLSearchParams({
              from: start.toISOString(),
              to: end.toISOString(),
            }),
        ).then((s) => ({
          label: start.toLocaleString("en-PK", {
            month: "short",
            year: "numeric",
            timeZone: "Asia/Karachi",
          }),
          value: s.settlements.providerEarnings,
        }));
      }),
    )
      .then((v) => {
        if (active) setRows(v);
      })
      .catch((e) => {
        if (active) setError(errorText(e));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);
  return loading ? (
    <Loading />
  ) : error ? (
    <ErrorBox message={error} />
  ) : (
    <Bars title="Monthly net earnings" rows={rows} format={money} />
  );
}
