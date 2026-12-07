import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Mail, MapPin, Phone, Send, Clock, Shield, Truck, Headphones } from "lucide-react";
import { SuntreeLogo } from "@/components/suntree/BrandMarks";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { useState, type FormEvent } from "react";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "تواصل معنا | سنتري SUNTREE" },
      {
        name: "description",
        content: "تواصل مع فريق سنتري للدعم الفني والاستفسارات حول منتجات الطاقة والإنارة. نحن هنا للمساعدة.",
      },
      { property: "og:title", content: "تواصل معنا | سنتري" },
      { property: "og:description", content: "فريق دعم سنتري متاح للرد على استفساراتك حول القواطع والمصابيح والانفرترات." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ContactPage,
});

function ContactPage() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "",
    message: "",
  });
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    if (!formData.name.trim() || !formData.email.trim() || !formData.phone.trim() || !formData.subject.trim() || !formData.message.trim()) {
      toast.error("يرجى ملء جميع الحقول المطلوبة");
      return;
    }

    if (!/^\S+@\S+\.\S+$/.test(formData.email)) {
      toast.error("صيغة البريد الإلكتروني غير صحيحة");
      return;
    }

    if (!/^7\d{8}$/.test(formData.phone.replace(/\s/g, ""))) {
      toast.error("رقم الجوال يجب أن يبدأ بـ 7 ويتكون من 9 أرقام");
      return;
    }

    setBusy(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      setSubmitted(true);
      toast.success("تم إرسال رسالتك بنجاح! سنتواصل معك خلال 24 ساعة");
    } catch {
      toast.error("حدث خطأ. يرجى المحاولة مرة أخرى");
    } finally {
      setBusy(false);
    }
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-surface-canvas">
        <div className="categories-ambient-bg mx-auto min-h-screen w-full max-w-[430px] bg-background sm:imported-shadow-1">
          <header className="grid grid-cols-[44px_1fr_44px] items-center px-4 pt-4 pb-5">
            <Link
              to="/"
              search={{ tab: undefined }}
              aria-label="العودة للرئيسية"
              className="store-control flex h-11 w-11 items-center justify-center rounded-2xl bg-surface text-primary imported-shadow-2"
            >
              <ArrowRight className="h-5 w-5" />
            </Link>
            <Link to="/" search={{ tab: undefined }} aria-label="سنتري - الرئيسية" className="justify-self-center">
              <SuntreeLogo />
            </Link>
            <span />
          </header>
          <main className="px-4 pb-16">
            <div className="product-card-surface rounded-[24px] p-6 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-soft text-primary mx-auto">
                <Send className="h-8 w-8" strokeWidth={1.5} />
              </div>
              <h1 className="mt-4 text-xl font-black text-foreground">تم إرسال رسالتك</h1>
              <p className="mt-2 text-sm leading-7 text-muted-foreground">
                شكراً لتواصلك مع سنتري. فريق الدعم سيراجع رسالتك ويرد عليك خلال 24 ساعة.
              </p>
              <Button
                type="button"
                onClick={() => void navigate({ to: "/", search: { tab: undefined } })}
                className="cart-checkout-surface mt-6 h-12 rounded-xl px-8 font-black text-primary-foreground"
              >
                العودة للرئيسية
              </Button>
            </div>
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface-canvas">
      <div className="categories-ambient-bg mx-auto min-h-screen w-full max-w-[430px] bg-background sm:imported-shadow-1">
        <header className="grid grid-cols-[44px_1fr_44px] items-center px-4 pt-4 pb-5">
          <Link
            to="/"
            search={{ tab: undefined }}
            aria-label="العودة للرئيسية"
            className="store-control flex h-11 w-11 items-center justify-center rounded-2xl bg-surface text-primary imported-shadow-2"
          >
            <ArrowRight className="h-5 w-5" />
          </Link>
          <Link to="/" search={{ tab: undefined }} aria-label="سنتري - الرئيسية" className="justify-self-center">
            <SuntreeLogo />
          </Link>
          <span />
        </header>
        <main className="px-4 pb-16">
          <div className="product-card-surface rounded-[24px] p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
                <Headphones className="h-6 w-6" />
              </div>
              <h1 className="text-2xl font-black text-brand-wordmark">تواصل معنا</h1>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">فريق دعم سنتري متاح للمساعدة في أي استفسار</p>
          </div>

          <div className="mt-4 space-y-3">
            <a href="tel:+967771234567" className="product-card-surface rounded-[20px] p-4 flex items-center gap-3 group">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                <Phone className="h-5.5 w-5.5" />
              </div>
              <div className="flex-1">
                <p className="text-xs font-bold text-muted-foreground">الهاتف / واتساب</p>
                <p className="font-bold text-foreground">+967 77 123 4567</p>
                <p className="text-xs text-muted-foreground">متاح من 8 صباحاً - 8 مساءً</p>
              </div>
            </a>

            <a href="mailto:support@suntree-ye.com" className="product-card-surface rounded-[20px] p-4 flex items-center gap-3 group">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                <Mail className="h-5.5 w-5.5" />
              </div>
              <div className="flex-1">
                <p className="text-xs font-bold text-muted-foreground">البريد الإلكتروني</p>
                <p className="font-bold text-foreground">support@suntree-ye.com</p>
                <p className="text-xs text-muted-foreground">نرد خلال 24 ساعة في أيام العمل</p>
              </div>
            </a>

            <div className="product-card-surface rounded-[20px] p-4 flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <MapPin className="h-5.5 w-5.5" />
              </div>
              <div className="flex-1">
                <p className="text-xs font-bold text-muted-foreground">المقر الرئيسي</p>
                <p className="font-bold text-foreground">صنعاء، اليمن - شارع الزبيري</p>
                <p className="text-xs text-muted-foreground">قرب جولة المصباحي</p>
              </div>
            </div>
          </div>

          <div className="mt-5 rounded-[24px] bg-surface-subtle p-4">
            <h2 className="text-base font-black text-foreground flex items-center gap-2">
              <Clock className="h-5 w-5 text-primary" />
              أوقات الدوام
            </h2>
            <div className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between text-foreground">
                <span>السبت - الأربعاء</span>
                <span className="font-bold">8:00 ص - 8:00 م</span>
              </div>
              <div className="flex justify-between text-foreground">
                <span>الخميس</span>
                <span className="font-bold">8:00 ص - 2:00 م</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>الجمعة</span>
                <span className="font-bold">مغلق</span>
              </div>
            </div>
          </div>

          <div className="mt-4 product-card-surface rounded-[24px] p-5">
            <h2 className="text-base font-black text-foreground flex items-center gap-2">
              <Shield className="h-5 w-5 text-primary" />
              خدمات الدعم
            </h2>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Link
                to="/categories"
                className="flex flex-col items-center gap-1.5 rounded-xl bg-surface-subtle p-3 text-center group"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-soft text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                  <Truck className="h-5 w-5" />
                </div>
                <span className="text-xs font-bold text-foreground">الشحن والتوصيل</span>
              </Link>
              <Link
                to="/terms"
                className="flex flex-col items-center gap-1.5 rounded-xl bg-surface-subtle p-3 text-center group"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-soft text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                  <Shield className="h-5 w-5" />
                </div>
                <span className="text-xs font-bold text-foreground">الضمان والاستبدال</span>
              </Link>
              <Link
                to="/privacy"
                className="flex flex-col items-center gap-1.5 rounded-xl bg-surface-subtle p-3 text-center group"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-soft text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                  <Headphones className="h-5 w-5" />
                </div>
                <span className="text-xs font-bold text-foreground">الدعم الفني</span>
              </Link>
              <Link
                to="/categories"
                params={{ categoryId: "all" }}
                className="flex flex-col items-center gap-1.5 rounded-xl bg-surface-subtle p-3 text-center group"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-soft text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                  <MapPin className="h-5 w-5" />
                </div>
                <span className="text-xs font-bold text-foreground">المعارض والموزعون</span>
              </Link>
            </div>
          </div>

          <div className="mt-4 product-card-surface rounded-[24px] p-5">
            <h2 className="text-base font-black text-foreground flex items-center gap-2">
              <Mail className="h-5 w-5 text-primary" />
              أرسل لنا رسالة
            </h2>
            <form onSubmit={handleSubmit} className="mt-4 space-y-3" noValidate>
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs font-bold text-foreground">
                  الاسم الكامل
                  <Input
                    required
                    autoComplete="name"
                    value={formData.name}
                    onChange={(e) => handleChange("name", e.target.value)}
                    className="mt-1.5 h-11 rounded-xl bg-surface-subtle"
                    placeholder="أحمد محمد"
                  />
                </label>
                <label className="block text-xs font-bold text-foreground">
                  البريد الإلكتروني
                  <Input
                    required
                    type="email"
                    autoComplete="email"
                    value={formData.email}
                    onChange={(e) => handleChange("email", e.target.value)}
                    className="mt-1.5 h-11 rounded-xl bg-surface-subtle"
                    placeholder="ahmed@example.com"
                    dir="ltr"
                  />
                </label>
              </div>
              <label className="block text-xs font-bold text-foreground">
                رقم الجوال
                <Input
                  required
                  autoComplete="tel"
                  inputMode="tel"
                  value={formData.phone}
                  onChange={(e) => handleChange("phone", e.target.value)}
                  className="mt-1.5 h-11 rounded-xl bg-surface-subtle"
                  placeholder="7XXXXXXXX"
                  dir="ltr"
                />
              </label>
              <label className="block text-xs font-bold text-foreground">
                الموضوع
                <select
                  required
                  value={formData.subject}
                  onChange={(e) => handleChange("subject", e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl bg-surface-subtle px-3 text-right text-sm font-medium text-foreground"
                >
                  <option value="">اختر الموضوع</option>
                  <option value="inquiry">استفسار عام</option>
                  <option value="technical">دعم فني</option>
                  <option value="order">متابعة طلب</option>
                  <option value="warranty">الضمان والاستبدال</option>
                  <option value="distribution">تصبح موزعاً</option>
                  <option value="other">أخرى</option>
                </select>
              </label>
              <label className="block text-xs font-bold text-foreground">
                الرسالة
                <Textarea
                  required
                  value={formData.message}
                  onChange={(e) => handleChange("message", e.target.value)}
                  rows={4}
                  className="mt-1.5 rounded-xl bg-surface-subtle p-3 text-sm font-medium text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                  placeholder="اكتب رسالتك هنا..."
                />
              </label>
              <Button
                disabled={busy}
                type="submit"
                className="cart-checkout-surface h-12 w-full rounded-xl text-sm font-black text-primary-foreground flex items-center justify-center gap-2"
              >
                {busy ? (
                  <>
                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/></svg>
                    جارٍ الإرسال...
                  </>
                ) : (
                  <>
                    <Send className="h-5 w-5" />
                    إرسال الرسالة
                  </>
                )}
              </Button>
            </form>
          </div>
        </main>
      </div>
    </div>
  );
}