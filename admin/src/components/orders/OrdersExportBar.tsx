import { FileSpreadsheet, FileText, Plus } from "lucide-react";
import { toast } from "sonner";

export function OrdersExportBar() {
  return (
    <section className="grid grid-cols-3 gap-2 sm:gap-3">
      <button
        type="button"
        onClick={() => toast("فتح نموذج إضافة طلب يدوي")}
        className="flex h-12 items-center justify-center gap-1.5 rounded-xl bg-primary px-1 text-[11px] font-extrabold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 active:scale-[0.98] sm:h-14 sm:text-[14px]"
      >
        <Plus className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" strokeWidth={2.5} />
        <span className="whitespace-nowrap">إضافة طلب يدوي</span>
      </button>

      <button
        type="button"
        onClick={() => toast.success("جاري تجهيز ملف PDF للطلبات المعروضة")}
        className="flex h-12 items-center justify-center gap-1.5 rounded-xl border border-destructive/35 bg-destructive/6 px-1 text-[11px] font-extrabold text-destructive transition-colors hover:bg-destructive/12 active:scale-[0.98] sm:h-14 sm:text-[14px]"
      >
        <FileText className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" strokeWidth={2} />
        <span className="whitespace-nowrap">تصدير PDF</span>
      </button>

      <button
        type="button"
        onClick={() => toast.success("جاري تجهيز ملف Excel للطلبات المعروضة")}
        className="flex h-12 items-center justify-center gap-1.5 rounded-xl border border-status-completed-fg/35 bg-status-completed-bg/55 px-1 text-[11px] font-extrabold text-status-completed-fg transition-colors hover:bg-status-completed-bg active:scale-[0.98] sm:h-14 sm:text-[14px]"
      >
        <FileSpreadsheet className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" strokeWidth={2} />
        <span className="whitespace-nowrap">تصدير Excel</span>
      </button>
    </section>
  );
}
