import { Link } from "@tanstack/react-router";
import { Home, LayoutGrid, Package, ShoppingCart, User } from "lucide-react";

export type NavTab = "home" | "categories" | "cart" | "orders" | "account";

interface BottomNavProps {
  activeTab: NavTab;
  cartCount: number;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: typeof Home }[] = [
  { id: "home", label: "الرئيسية", icon: Home },
  { id: "categories", label: "الأقسام", icon: LayoutGrid },
  { id: "cart", label: "السلة", icon: ShoppingCart },
  { id: "orders", label: "الطلبات", icon: Package },
  { id: "account", label: "حسابي", icon: User },
];

export function BottomNav({ activeTab, cartCount }: BottomNavProps) {
  return (
    <nav
      aria-label="التنقل الرئيسي"
      className="premium-bottom-nav fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-[430px] px-3 pb-3 pt-1"
    >
      <div
        data-active={activeTab}
        className="nav-motion-track floating-nav-bar grid grid-cols-5 items-center rounded-[28px] px-1.5 py-2"
      >
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          const itemClass = `nav-motion-item relative flex flex-col items-center justify-center gap-0.5 rounded-[20px] py-1.5 ${
            isActive
              ? "text-primary-soft-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`;

          const content = (
            <>
              <span className="relative flex items-center justify-center">
                <Icon
                  key={`${id}-${isActive}`}
                  className={`nav-motion-icon h-5 w-5 ${
                    isActive && (id === "home" || id === "categories")
                      ? "fill-primary text-primary"
                      : ""
                  }`}
                  strokeWidth={isActive ? 2.2 : 1.9}
                />
                {id === "cart" && cartCount > 0 ? (
                  <span
                    key={cartCount}
                    className="cart-count-badge font-latin absolute -top-2 -left-2.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground"
                  >
                    {cartCount}
                  </span>
                ) : null}
              </span>
              <span
                className={`text-[11px] leading-tight ${isActive ? "font-extrabold" : "font-semibold"}`}
              >
                {label}
              </span>
            </>
          );

          if (id === "categories") {
            return (
              <Link
                key={id}
                to="/categories"
                aria-current={isActive ? "page" : undefined}
                className={itemClass}
              >
                {content}
              </Link>
            );
          }

          return (
            <Link
              key={id}
              to="/"
              search={{ tab: id === "home" ? undefined : id }}
              data-cart-target={id === "cart" ? "true" : undefined}
              aria-current={isActive ? "page" : undefined}
              className={itemClass}
            >
              {content}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
