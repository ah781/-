import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2, KeyRound } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SuntreeLogo } from "@/components/suntree/BrandMarks";
import { useAuth } from "@/context/auth";
import { getAuthErrorMessage } from "@/lib/auth-errors";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "تعيين كلمة مرور جديدة | سنتري SUNTREE" },
      { name: "description", content: "عيّن كلمة مرور جديدة وآمنة لحسابك في متجر سنتري." },
      { property: "og:title", content: "استعادة كلمة مرور حساب سنتري" },
      { property: "og:description", content: "أكمل استعادة حسابك بتعيين كلمة مرور جديدة." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const { updatePassword } = useAuth();
  const navigate = useNavigate();
  const [validRecovery, setValidRecovery] = useState(false);
  const [checked, setChecked] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [complete, setComplete] = useState(false);

  useEffect(() => {
    const hash = window.location.hash;
    setValidRecovery(new URLSearchParams(hash.replace(/^#/, "")).has("reset"));
    setChecked(true);
  }, []);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (password.length < 12) {
      toast.error("كلمة المرور يجب أن تكون 12 حرفًا على الأقل");
      return;
    }
    if (password !== confirmation) {
      toast.error("كلمتا المرور غير متطابقتين");
      return;
    }
    setBusy(true);
    try {
      await updatePassword(password);
      setComplete(true);
      toast.success("تم تغيير كلمة المرور بنجاح");
    } catch (error) {
      toast.error(getAuthErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface-canvas">
      <div className="categories-ambient-bg mx-auto min-h-screen w-full max-w-[430px] bg-background sm:imported-shadow-1">
        <header className="grid grid-cols-[44px_1fr_44px] items-center px-4 pt-4 pb-5">
          <Link
            to="/auth"
            aria-label="العودة لتسجيل الدخول"
            className="store-control flex h-11 w-11 items-center justify-center rounded-2xl bg-surface text-primary imported-shadow-2"
          >
            <ArrowRight className="h-5 w-5" />
          </Link>
          <div className="justify-self-center">
            <SuntreeLogo />
          </div>
          <span />
        </header>
        <main className="px-4 pb-16">
          <div className="product-card-surface rounded-[24px] p-5">
            {complete ? (
              <div className="flex flex-col items-center py-6 text-center">
                <CheckCircle2 className="h-16 w-16 text-primary" strokeWidth={1.4} />
                <h1 className="mt-4 text-xl font-black text-foreground">تم تحديث كلمة المرور</h1>
                <p className="mt-2 text-sm text-muted-foreground">
                  يمكنك الآن متابعة استخدام حسابك بأمان.
                </p>
                <Button
                  type="button"
                  onClick={() => void navigate({ to: "/", search: { tab: "account" } })}
                  className="cart-checkout-surface mt-6 h-12 rounded-xl px-7 font-black text-primary-foreground"
                >
                  الانتقال إلى حسابي
                </Button>
              </div>
            ) : !checked ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                جارٍ التحقق من الرابط...
              </p>
            ) : !validRecovery ? (
              <div className="py-5 text-center">
                <h1 className="text-xl font-black text-foreground">رابط الاستعادة غير صالح</h1>
                <p className="mt-2 text-sm leading-7 text-muted-foreground">
                  اطلب رابطاً جديداً لاستعادة كلمة المرور.
                </p>
                <Button
                  asChild
                  className="cart-checkout-surface mt-5 h-12 rounded-xl px-7 text-primary-foreground"
                >
                  <Link to="/auth">طلب رابط جديد</Link>
                </Button>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
                    <KeyRound className="h-6 w-6" />
                  </div>
                  <div>
                    <h1 className="text-xl font-black text-foreground">كلمة مرور جديدة</h1>
                    <p className="mt-1 text-xs text-muted-foreground">استخدم 12 حرفًا على الأقل.</p>
                  </div>
                </div>
                <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                  <label className="block text-xs font-bold text-foreground">
                    كلمة المرور الجديدة
                    <Input
                      required
                      minLength={12}
                      type="password"
                      autoComplete="new-password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      className="mt-1.5 h-12 rounded-xl bg-surface-subtle"
                      dir="ltr"
                    />
                  </label>
                  <label className="block text-xs font-bold text-foreground">
                    تأكيد كلمة المرور
                    <Input
                      required
                      minLength={12}
                      type="password"
                      autoComplete="new-password"
                      value={confirmation}
                      onChange={(event) => setConfirmation(event.target.value)}
                      className="mt-1.5 h-12 rounded-xl bg-surface-subtle"
                      dir="ltr"
                    />
                  </label>
                  <Button
                    disabled={busy}
                    type="submit"
                    className="cart-checkout-surface h-12 w-full rounded-xl font-black text-primary-foreground"
                  >
                    {busy ? "جارٍ الحفظ..." : "حفظ كلمة المرور"}
                  </Button>
                </form>
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
