import { useEffect, useState } from "react";
import { supabase } from "@/integrations/mariadb/client";
import type { PeriodKey, PeriodStats } from "@/data/dashboard-data";
import { z } from "zod";

const summary = z.object({
  sales: z.number(),
  orders: z.number().int(),
  points: z.array(z.object({ label: z.string(), sales: z.number() })),
});
// Local contract for an additive RPC; generated Supabase types belong to the managed project.
export function useSummary(period: PeriodKey) {
  const [result, setResult] = useState<{
    period: PeriodKey;
    value?: z.infer<typeof summary> | undefined;
  }>();
  useEffect(() => {
    let active = true;
    async function read() {
      try {
        const { data, error } = await supabase.rpc(
          "admin_dashboard" as never,
          { period_in: period } as never,
        );
        const parsed = summary.safeParse(data);
        if (active)
          setResult({ period, value: !error && parsed.success ? parsed.data : undefined });
      } catch {
        if (active) setResult({ period });
      }
    }
    void read();
    return () => {
      active = false;
    };
  }, [period]);
  const value = result?.period === period ? result.value : undefined;
  const points = value?.points ?? [];
  const maxY = Math.max(1, ...points.map((p) => p.sales));
  const stats: PeriodStats = {
    key: period,
    label: "",
    totalSales: value?.sales.toLocaleString("ar-YE") ?? "—",
    totalOrders: value?.orders.toLocaleString("ar-YE") ?? "—",
    salesGrowth: "—",
    ordersGrowth: "—",
    profit: "—",
    points,
    maxY,
    yTicks: [0, maxY / 2, maxY],
  };
  return {
    stats,
    message: value
      ? ""
      : result?.period === period
        ? "تعذرت قراءة التقرير. تحقق من صلاحية التقارير وتحديث قاعدة البيانات."
        : "جارٍ تحميل التقرير…",
  };
}
