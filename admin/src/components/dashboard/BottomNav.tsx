import { BarChart3, Box, Home, MoreHorizontal, ShoppingCart } from "lucide-react";
import { useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import type { NavTabKey } from "@/data/dashboard-data";

interface BottomNavProps {
  activeTab: NavTabKey;
  onTabChange: (tab: NavTabKey) => void;
}

const NAV_ITEMS: Array<{ key: NavTabKey; label: string; icon: typeof Home }> = [
  { key: "home", label: "الرئيسية", icon: Home },
  { key: "products", label: "المنتجات", icon: Box },
  { key: "orders", label: "الطلبات", icon: ShoppingCart },
  { key: "reports", label: "التقارير", icon: BarChart3 },
  { key: "more", label: "المزيد", icon: MoreHorizontal },
];

export function BottomNav({ activeTab, onTabChange }: BottomNavProps) {
  const navigate = useNavigate();
  const paths = {home: "/", products: "/products", orders: "/orders", reports: "/reports", more: "/more"} as const;
  return (
    <nav
      aria-label="التنقل الرئيسي"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/98 shadow-[0_-4px_16px_-4px_oklch(0.2_0.02_160_/_8%)] backdrop-blur-sm"
    >
      <div className="mx-auto grid max-w-5xl grid-cols-5 items-center gap-1 px-2.5 py-2 sm:px-5">
        {NAV_ITEMS.map(({ key, label, icon: Icon }) => {
          const isActive = key === activeTab;
          return (
            <Button
              key={key}
              type="button"
              variant="ghost"
              onClick={() => { if (key === "products" || key === "more") void navigate({to:paths[key]}); else onTabChange(key); }}
              aria-current={isActive ? "page" : undefined}
              className={`h-auto flex flex-col items-center justify-center gap-1 rounded-2xl py-2 text-[11px] font-bold transition-colors sm:text-xs ${
                isActive
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-foreground/80 hover:bg-muted/70"
              }`}
            >
              <Icon className="h-5 w-5" strokeWidth={isActive ? 2.1 : 1.8} />
              <span>{label}</span>
            </Button>
          );
        })}
      </div>
    </nav>
  );
}