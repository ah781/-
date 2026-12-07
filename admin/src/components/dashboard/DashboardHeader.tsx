import { Bell, ChevronDown, Eye, Menu, User } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/mariadb/client";
import brandLogo from "@/assets/suntree-brand-transparent.png";

interface DashboardHeaderProps {
  onOpenMenu: () => void;
  onPreviewStore: () => void;
}

export function DashboardHeader({ onOpenMenu, onPreviewStore }: DashboardHeaderProps) {
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  return (
    <header className="suntree-header-bg sticky top-0 z-40 text-primary-foreground shadow-sm">
      <div className="mx-auto flex h-[58px] max-w-5xl items-center justify-between gap-1 px-2 sm:h-[62px] sm:gap-2 sm:px-5">
        {/* Right side (RTL start): Hamburger + Store preview */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="فتح القائمة"
            className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-primary-foreground/10 sm:h-9 sm:w-9"
          >
            <Menu className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={1.9} />
          </button>

          <button
            type="button"
            onClick={onPreviewStore}
            className="flex items-center gap-1 whitespace-nowrap rounded-lg border border-primary-foreground/55 px-2 py-1 text-[10px] font-bold transition-colors hover:bg-primary-foreground/10 sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-xs"
          >
            <span>معاينة المتجر</span>
            <Eye className="h-3 w-3 opacity-95 sm:h-3.5 sm:w-3.5" strokeWidth={2} />
          </button>
        </div>

        {/* Center: Suntree Brand Logo */}
        <img src={brandLogo} alt="سنتري SUNTREE" className="h-10 w-24 shrink-0 object-contain brightness-0 invert sm:h-12 sm:w-28" />

        {/* Left side (RTL end): Admin profile + Divider + Notifications */}
        <div className="relative flex shrink-0 items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={() => {
              setShowProfileMenu((v) => !v);
              setShowNotifications(false);
            }}
            className="flex items-center gap-1 rounded-lg py-1 transition-colors hover:bg-primary-foreground/10 sm:gap-1.5 sm:px-1.5"
          >
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-foreground/18 ring-1 ring-primary-foreground/20 sm:h-8 sm:w-8">
              <User className="h-4 w-4 fill-primary-foreground text-primary-foreground sm:h-4.5 sm:w-4.5" />
            </div>
            <div className="flex flex-col items-start text-right leading-tight">
              <span className="text-[8.5px] font-medium opacity-80 sm:text-[9.5px]">المسؤول</span>
              <span className="text-[10px] font-bold whitespace-nowrap sm:text-[11px]">
                الحساب الإداري
              </span>
            </div>
            <ChevronDown className="h-3 w-3 opacity-85 sm:h-3.5 sm:w-3.5" />
          </button>

          <span className="h-5 w-px bg-primary-foreground/25 sm:h-6" aria-hidden="true" />

          <button
            type="button"
            onClick={() => {
              setShowNotifications((v) => !v);
              setShowProfileMenu(false);
            }}
            aria-label="الإشعارات"
            className="relative flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-primary-foreground/10 sm:h-9 sm:w-9"
          >
            <Bell className="h-4.5 w-4.5 sm:h-5 sm:w-5" strokeWidth={2} />

          </button>

          {showNotifications && (
            <div className="absolute top-12 left-0 z-50 w-72 rounded-2xl border border-border bg-card p-3 text-foreground shadow-xl">
              <div className="mb-2 flex items-center justify-between border-b border-border pb-2">
                <span className="text-xs font-extrabold">الإشعارات</span>
                <button
                  type="button"
                  onClick={() => setShowNotifications(false)}
                  className="text-[11px] font-semibold text-status-completed-fg"
                >
                  إغلاق
                </button>
              </div>
              <p className="py-2 text-sm text-muted-foreground">الإشعارات غير متصلة بعد.</p>
            </div>
          )}

          {showProfileMenu && (
            <div className="absolute top-12 left-10 z-50 w-48 rounded-2xl border border-border bg-card p-2 text-foreground shadow-xl">
              <div className="border-b border-border px-2.5 py-2 text-right">
                <p className="text-xs font-bold">الحساب الإداري</p>
                <p className="text-[11px] text-muted-foreground">لوحة سنتري</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowProfileMenu(false);
                  toast("إعدادات الحساب غير متاحة بعد");
                }}
                className="mt-1 w-full rounded-lg px-2.5 py-1.5 text-right text-xs font-semibold hover:bg-muted"
              >
                إعدادات الحساب
              </button>
              <button
                type="button"
                onClick={async () => {
                  const { error } = await supabase.auth.signOut();
                  if (error) toast.error("تعذر تسجيل الخروج");
                  else setShowProfileMenu(false);
                }}
                className="w-full rounded-lg px-2.5 py-1.5 text-right text-xs font-semibold text-destructive hover:bg-muted"
              >
                تسجيل الخروج
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
