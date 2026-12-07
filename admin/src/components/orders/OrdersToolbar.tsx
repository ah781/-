import { ArrowUpDown, ListFilter, Search } from "lucide-react";
import { useState } from "react";

export type OrdersSort = "newest" | "oldest" | "highest" | "lowest";

export interface OrdersFilter {
  city: string | null;
  bigOnly: boolean;
}

const SORT_OPTIONS: Array<{ key: OrdersSort; label: string }> = [
  { key: "newest", label: "الأحدث أولاً" },
  { key: "oldest", label: "الأقدم أولاً" },
  { key: "highest", label: "الأعلى مبلغاً" },
  { key: "lowest", label: "الأقل مبلغاً" },
];

interface OrdersToolbarProps {
  query: string;
  onQueryChange: (value: string) => void;
  sort: OrdersSort;
  onSortChange: (value: OrdersSort) => void;
  filter: OrdersFilter;
  onFilterChange: (value: OrdersFilter) => void;
  cities: string[];
}

export function OrdersToolbar({
  query,
  onQueryChange,
  sort,
  onSortChange,
  filter,
  onFilterChange,
  cities,
}: OrdersToolbarProps) {
  const [menu, setMenu] = useState<"sort" | "filter" | null>(null);
  const activeSort = SORT_OPTIONS.find((option) => option.key === sort);
  const filterCount = (filter.city ? 1 : 0) + (filter.bigOnly ? 1 : 0);

  return (
    <div className="flex items-stretch gap-1.5">
      <label className="relative flex min-w-0 flex-1 items-center">
        <Search className="pointer-events-none absolute right-2.5 h-4 w-4 text-muted-foreground" />
        <input
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="البحث برقم الطلب أو اسم العميل..."
          className="h-10 w-full rounded-xl border border-border bg-card pr-8 pl-2.5 text-[12px] font-semibold text-foreground placeholder:text-muted-foreground/80 focus:border-primary focus:outline-none sm:h-11 sm:pl-3 sm:text-sm"
        />
      </label>

      <div className="relative">
        <button
          type="button"
          onClick={() => setMenu(menu === "sort" ? null : "sort")}
          aria-label="ترتيب الطلبات"
          className="flex h-10 items-center gap-1 rounded-xl border border-border bg-card px-2 text-[12px] font-bold whitespace-nowrap transition-colors hover:bg-muted/60 sm:h-11 sm:gap-1.5 sm:px-3.5 sm:text-[13px]"
        >
          <ArrowUpDown className="h-3.5 w-3.5 text-status-completed-fg" strokeWidth={2.2} />
          <span className="hidden sm:inline">{activeSort?.label ?? "ترتيب"}</span>
          <span className="sm:hidden">ترتيب</span>
        </button>

        {menu === "sort" && (
          <>
            <button
              type="button"
              aria-label="إغلاق قائمة الترتيب"
              onClick={() => setMenu(null)}
              className="fixed inset-0 z-20 cursor-default"
            />
            <div className="absolute top-11 left-0 z-30 w-44 rounded-xl border border-border bg-card p-1 shadow-xl">
              {SORT_OPTIONS.map((option) => (
                <button
                  key={option.key}
                  type="button"
                  onClick={() => {
                    onSortChange(option.key);
                    setMenu(null);
                  }}
                  className={`w-full rounded-lg px-2.5 py-2 text-right text-[12px] font-semibold transition-colors ${
                    option.key === sort ? "bg-primary text-primary-foreground" : "hover:bg-muted"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      <div className="relative">
        <button
          type="button"
          onClick={() => setMenu(menu === "filter" ? null : "filter")}
          aria-label="تصفية الطلبات"
          className="flex h-10 items-center gap-1 rounded-xl border border-border bg-card px-2 text-[12px] font-bold whitespace-nowrap transition-colors hover:bg-muted/60 sm:h-11 sm:gap-1.5 sm:px-3.5 sm:text-[13px]"
        >
          <ListFilter className="h-3.5 w-3.5 text-status-completed-fg" strokeWidth={2.2} />
          <span>تصفية</span>
          {filterCount > 0 && (
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[9px] font-extrabold text-primary-foreground">
              {filterCount}
            </span>
          )}
        </button>

        {menu === "filter" && (
          <>
            <button
              type="button"
              aria-label="إغلاق قائمة التصفية"
              onClick={() => setMenu(null)}
              className="fixed inset-0 z-20 cursor-default"
            />
            <div className="absolute top-11 left-0 z-30 w-56 rounded-xl border border-border bg-card p-2 shadow-xl">
              <p className="px-1 pb-1 text-[11px] font-extrabold text-muted-foreground">
                التصفية حسب المدينة
              </p>
              <div className="max-h-36 space-y-0.5 overflow-y-auto">
                <button
                  type="button"
                  onClick={() => {
                    onFilterChange({ ...filter, city: null });
                    setMenu(null);
                  }}
                  className={`w-full rounded-lg px-2 py-1.5 text-right text-[12px] font-semibold transition-colors ${
                    filter.city === null ? "bg-primary text-primary-foreground" : "hover:bg-muted"
                  }`}
                >
                  كل المدن
                </button>
                {cities.map((city) => (
                  <button
                    key={city}
                    type="button"
                    onClick={() => {
                      onFilterChange({ ...filter, city });
                      setMenu(null);
                    }}
                    className={`w-full rounded-lg px-2 py-1.5 text-right text-[12px] font-semibold transition-colors ${
                      filter.city === city
                        ? "bg-primary text-primary-foreground"
                        : "hover:bg-muted"
                    }`}
                  >
                    {city}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  onFilterChange({ ...filter, bigOnly: !filter.bigOnly });
                }}
                className="mt-2 flex w-full items-center justify-between gap-2 rounded-lg border border-border px-2 py-1.5 text-[12px] font-semibold transition-colors hover:bg-muted"
              >
                <span>أكثر من 3,000 ريال</span>
                <span
                  className={`flex h-4 w-7 items-center rounded-full px-0.5 transition-colors ${
                    filter.bigOnly ? "bg-primary" : "bg-muted-foreground/35"
                  }`}
                >
                  <span
                    className={`h-3 w-3 rounded-full bg-card transition-transform ${
                      filter.bigOnly ? "-translate-x-3" : "translate-x-0"
                    }`}
                  />
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onFilterChange({ city: null, bigOnly: false });
                  setMenu(null);
                }}
                className="mt-1.5 w-full rounded-lg px-2 py-1.5 text-center text-[11px] font-bold text-destructive hover:bg-muted"
              >
                إعادة تعيين التصفية
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
