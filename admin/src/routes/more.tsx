import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { BarChart3, Box, Code2, Database, FileText, Grid2X2, Image, Landmark, Layers, Palette, Receipt, Settings, ShieldCheck, ShoppingCart, Tag, Truck, UserCheck, Users, Wallet, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AdminPage, PageBanner, pageMeta } from '@/components/products/AdminPage';
import cover from '@/assets/suntree-breakers.webp';

export const Route=createFileRoute('/more')({head:()=>pageMeta('المزيد','أقسام إدارة متجر سنتري للمنتجات والمبيعات والمخزون والتقارير والإعدادات.'),component:MorePage});

type MoreRoute = '/products' | '/categories' | '/banners' | '/orders' | '/inventory' | '/reports' | '/banks' | '/settings' | '/employees' | '/receipts' | '/backups';
type MoreCard = { title: string; subtitle: string; icon: LucideIcon; to?: MoreRoute; highlight?: boolean; badge?: number };
type MoreSection = { title: string; icon: LucideIcon; items: MoreCard[] };

const SECTIONS: MoreSection[] = [
  {
    title: 'إدارة محتوى المتجر',
    icon: Layers,
    items: [
      { title: 'المنتجات', subtitle: 'إضافة وتعديل المنتجات', icon: Box, to: '/products', highlight: true },
      { title: 'الأقسام', subtitle: 'إضافة وتنظيم الأقسام', icon: Grid2X2, to: '/categories' },
      { title: 'العروض والخصومات', subtitle: 'إنشاء وإدارة العروض', icon: Tag },
      { title: 'إدارة البنرات', subtitle: 'إضافة وتعديل البنرات', icon: Image, to: '/banners' },
    ],
  },
  {
    title: 'المبيعات والعمليات',
    icon: ShoppingCart,
    items: [
      { title: 'الطلبات', subtitle: 'إدارة وتتبع الطلبات', icon: ShoppingCart, to: '/orders' },
      { title: 'السندات البنكية', subtitle: 'مراجعة سندات التحويل', icon: Receipt, to: '/receipts', highlight: true },
      { title: 'المخزون', subtitle: 'إدارة كمية المنتجات', icon: Box, to: '/inventory' },
      { title: 'التوصيل والشحن', subtitle: 'شركات وأسعار الشحن', icon: Truck },
    ],
  },
  {
    title: 'العملاء والحسابات',
    icon: Users,
    items: [
      { title: 'العملاء', subtitle: 'قائمة العملاء وبياناتهم', icon: Users },
      { title: 'الحسابات البنكية', subtitle: 'إضافة وتعديل حسابات التحويل', icon: Landmark, to: '/banks', highlight: true },
      { title: 'الموظفين والصلاحيات', to: '/employees', subtitle: 'إدارة المستخدمين والأدوار', icon: ShieldCheck },
      { title: 'المدفوعات', subtitle: 'طرق الدفع وإعداداتها', icon: Wallet },
    ],
  },
  {
    title: 'التقارير والتحليلات',
    icon: BarChart3,
    items: [
      { title: 'تقرير المبيعات', subtitle: 'إجمالي المبيعات والأرباح', icon: BarChart3, to: '/reports', highlight: true },
      { title: 'تقرير العملاء', subtitle: 'المبيعات حسب العملاء', icon: UserCheck, to: '/reports' },
      { title: 'تقرير الطلبات', subtitle: 'تفاصيل وحالة الطلبات', icon: ShoppingCart, to: '/reports' },
      { title: 'تقرير المنتجات', subtitle: 'الأكثر مبيعاً والمخزون', icon: FileText, to: '/reports' },
    ],
  },
  {
    title: 'إعدادات المتجر',
    icon: Settings,
    items: [
      { title: 'إعدادات المتجر', to: '/settings', subtitle: 'البيانات العامة والخيارات', icon: Settings, highlight: true },
      { title: 'المظهر والتصميم', subtitle: 'الألوان والشعار والواجهة', icon: Palette },
      { title: 'ربط التطبيقات (API)', subtitle: 'مفاتيح الربط والتكامل', icon: Code2 },
      { title: 'النسخ الاحتياطي والاستعادة', subtitle: 'تنزيل نسخ قاعدة البيانات', icon: Database, to: '/backups' },
    ],
  },
];

function MorePage() {
  const navigate = useNavigate();
  const [selected, setSelected] = useState<string | null>(null);

  return (
    <AdminPage active="more">
      <PageBanner
        title="المزيد"
        subtitle="إدارة شاملة لكل إعدادات وميزات المتجر"
        image={cover}
        icon={Settings}
      />

      <div className="space-y-3.5">
        {SECTIONS.map(({ title, icon: SectionIcon, items }) => (
          <section key={title} className="suntree-card p-3.5 sm:p-4">
            <h2 className="mb-3 flex items-center gap-2 text-base font-extrabold text-foreground">
              <SectionIcon className="size-5 text-primary" />
              <span>{title}</span>
            </h2>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {items.map(({ title: label, subtitle, icon: Icon, to, highlight, badge }) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => {
                    if (to) void navigate({ to });
                    else setSelected(label);
                  }}
                  className={`relative flex flex-col items-center justify-center gap-1.5 rounded-2xl border p-3.5 text-center transition-colors ${
                    highlight
                      ? 'border-primary/40 bg-kpi-sales-bg hover:bg-action-tile-hover'
                      : 'border-border bg-muted/40 hover:bg-muted'
                  }`}
                >
                  {badge !== undefined && (
                    <span className="absolute left-2.5 top-2.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-notification-badge px-1.5 text-[11px] font-extrabold text-primary-foreground tabular-nums">
                      {badge}
                    </span>
                  )}
                  <Icon className="size-6 text-primary" strokeWidth={1.8} />
                  <span className="text-sm font-extrabold text-foreground">{label}</span>
                  <span className="text-[11px] leading-snug text-muted-foreground">{subtitle}</span>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>

      <Dialog open={selected !== null} onOpenChange={(open) => { if (!open) setSelected(null); }}>
        <DialogContent dir="rtl">
          <DialogHeader>
            <DialogTitle>{selected}</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            يمكنك إدارة هذا القسم بعد ربط المتجر بقاعدة البيانات السحابية.
          </p>
          <Button variant="outline" onClick={() => setSelected(null)}>إغلاق</Button>
        </DialogContent>
      </Dialog>
    </AdminPage>
  );
}
