import { useState, type FormEvent, useCallback } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  Phone,
  UserRound,
  AlertCircle,
  Shield,
  Loader2,
} from "lucide-react";

import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/auth";
import { getAuthErrorMessage } from "@/lib/auth-errors";
import { isValidPhone } from "@/lib/location";

type AuthMode = "sign-in" | "sign-up" | "forgot";

const PASSWORD_MIN_LENGTH = 12;
const PASSWORD_MAX_LENGTH = 200;

const isDemo = import.meta.env["VITE_STOREFRONT_DEMO"] === "1";

function GoogleMark() {
  return (
    <svg aria-hidden="true" className="h-[18px] w-[18px]" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

function PasswordStrengthMeter({ password }: { password: string }) {
  if (!password) return null;

  let score = 0;
  const checks = {
    length: password.length >= PASSWORD_MIN_LENGTH,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /\d/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
  };

  Object.values(checks).forEach((check) => {
    if (check) score++;
  });

  const percentage = (score / 5) * 100;
  const labels = ["ضعيفة جداً", "ضعيفة", "متوسطة", "قوية", "قوية جداً"];
  const colors = ["bg-red-500", "bg-orange-500", "bg-yellow-500", "bg-lime-500", "bg-green-500"];

  return (
    <div className="space-y-2" role="progressbar" aria-valuenow={score} aria-valuemin={0} aria-valuemax={5} aria-label="قوة كلمة المرور">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-muted-foreground">قوة كلمة المرور</span>
        <span className="font-bold text-primary">{labels[score] || labels[0]}</span>
      </div>
      <div className="h-1.5 rounded-full bg-surface-subtle overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${colors[score] || colors[0]}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
      <div className="flex gap-1 text-[10px] text-muted-foreground">
        {Object.entries(checks).map(([key, passed]) => (
          <span key={key} className={`flex items-center gap-0.5 ${passed ? "text-green-600" : ""}`}>
            {passed ? <CheckCircle2 className="h-3 w-3" /> : <span className="h-3 w-3" />}
            {key === "length" && `طول ${PASSWORD_MIN_LENGTH}+`}
            {key === "uppercase" && "حرف كبير"}
            {key === "lowercase" && "حرف صغير"}
            {key === "number" && "رقم"}
            {key === "special" && "رمز خاص"}
          </span>
        ))}
      </div>
    </div>
  );
}

function GoogleSignInButton({ onClick, disabled }: { onClick: () => void; disabled: boolean }) {
  return (
    <Button
      disabled={disabled}
      type="button"
      variant="outline"
      onClick={onClick}
      className="google-sign-in-button h-12 w-full rounded-xl text-sm font-semibold flex items-center justify-center gap-2"
    >
      <GoogleMark />
      المتابعة باستخدام Google
    </Button>
  );
}

export function AuthView() {
  const { user, signIn, signUp, signInWithProvider, resetPassword } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<AuthMode>("sign-in");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmationSent, setConfirmationSent] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [errors, setErrors] = useState<{
    fullName?: string;
    phone?: string;
    email?: string;
    password?: string;
  }>({});
  const [touched, setTouched] = useState<{
    fullName?: boolean;
    phone?: boolean;
    email?: boolean;
    password?: boolean;
  }>({});

  const goToAccount = () => void navigate({ to: "/", search: { tab: "account" } });

  const validateField = useCallback((name: string, value: string) => {
    switch (name) {
      case "fullName":
        if (!value.trim()) return "الاسم الكامل مطلوب";
        if (value.trim().length < 2) return "الاسم قصير جداً";
        break;
      case "phone":
        if (!value) return "رقم الجوال مطلوب";
        if (!isValidPhone(value)) return "يجب أن يبدأ رقم الهاتف بـ 7 ويتكوّن من 9 أرقام";
        break;
      case "email":
        if (!value.trim()) return "البريد الإلكتروني مطلوب";
        if (!/^\S+@\S+\.\S+$/.test(value)) return "صيغة البريد غير صحيحة";
        if (value.length > 254) return "البريد الإلكتروني طويل جداً";
        break;
      case "password":
        if (!value) return "كلمة المرور مطلوبة";
        if (value.length < PASSWORD_MIN_LENGTH) return `كلمة المرور يجب أن تكون ${PASSWORD_MIN_LENGTH} حرفًا على الأقل`;
        if (value.length > PASSWORD_MAX_LENGTH) return `كلمة المرور يجب أن تكون ${PASSWORD_MAX_LENGTH} حرفًا كحد أقصى`;
        break;
    }
    return "";
  }, []);

  const handleBlur = (name: "fullName" | "phone" | "email" | "password", value: string) => {
    setTouched((prev) => ({ ...prev, [name]: true }));
    const error = validateField(name, value);
    setErrors((prev) => ({ ...prev, [name]: error }));
  };

  const handleChange = (name: "fullName" | "phone" | "email" | "password", value: string) => {
    const error = validateField(name, value);
    if (touched[name]) {
      setErrors((prev) => ({ ...prev, [name]: error }));
    }
    switch (name) {
      case "fullName":
        setFullName(value);
        break;
      case "phone":
        setPhone(value);
        break;
      case "email":
        setEmail(value);
        break;
      case "password":
        setPassword(value);
        break;
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    const newErrors: {
      fullName?: string;
      phone?: string;
      email?: string;
      password?: string;
    } = {};
    if (mode === "sign-up") {
      newErrors["fullName"] = validateField("fullName", fullName);
      newErrors["phone"] = validateField("phone", phone);
    }
    newErrors["email"] = validateField("email", email);
    if (mode !== "forgot") {
      newErrors["password"] = validateField("password", password);
    }

    const hasErrors = Object.values(newErrors).some((e) => e);
    setErrors(newErrors);
    setTouched({ fullName: true, phone: true, email: true, password: true });

    if (hasErrors) {
      toast.error("يرجى تصحيح الأخطاء في النموذج");
      return;
    }

    if (isDemo) {
      toast.info("تسجيل الدخول غير مفعّل في النسخة التجريبية");
      return;
    }

    setBusy(true);
    try {
      if (mode === "forgot") {
        await resetPassword(email);
        setResetSent(true);
        toast.success("تم إرسال رابط استعادة كلمة المرور");
      } else if (mode === "sign-up") {
        const result = await signUp({ fullName, phone, email, password });
        if (result === "confirmation") {
          setConfirmationSent(true);
        } else {
          toast.success("تم إنشاء حسابك بنجاح");
          goToAccount();
        }
      } else {
        await signIn(email, password);
        toast.success("مرحباً بعودتك");
        goToAccount();
      }
    } catch (error) {
      const message = getAuthErrorMessage(error);
      if (message.includes("rate limit") || message.includes("حاول بعد") || message.includes("429")) {
        toast.error("كثير من المحاولات. يرجى الانتظار 15 دقيقة قبل المحاولة مرة أخرى");
      } else if (message.includes("email") || message.includes("بريد")) {
        setErrors((prev) => ({ ...prev, email: message }));
      } else if (message.includes("password") || message.includes("كلمة")) {
        setErrors((prev) => ({ ...prev, password: message }));
      } else {
        toast.error(message);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSocial = async (provider: "google") => {
    if (isDemo) {
      toast.info("تسجيل الدخول غير مفعّل في النسخة التجريبية");
      return;
    }
    setBusy(true);
    try {
      const result = await signInWithProvider(provider);
      if (result === "signed-in") goToAccount();
    } catch (error) {
      toast.error(getAuthErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  if (user) {
    return (
      <section className="px-4 pt-6 pb-28">
        <div className="product-card-surface flex flex-col items-center rounded-[24px] px-6 py-10 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-soft text-primary">
            <CheckCircle2 className="h-10 w-10" strokeWidth={1.5} />
          </div>
          <h1 className="mt-4 text-xl font-black text-foreground">أنت مسجّل الدخول</h1>
          <p className="mt-2 text-sm text-muted-foreground" dir="auto">{user.email}</p>
          <Button type="button" onClick={goToAccount} className="cart-checkout-surface mt-6 h-12 rounded-xl px-8 font-black text-primary-foreground">
            الانتقال إلى حسابي
          </Button>
        </div>
      </section>
    );
  }

  if (confirmationSent) {
    return (
      <section className="px-4 pt-5 pb-28">
        <div className="product-card-surface flex flex-col items-center rounded-[24px] px-6 py-9 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-soft text-primary">
            <Mail className="h-8 w-8" strokeWidth={1.6} />
          </div>
          <h1 className="mt-4 text-xl font-black text-foreground">تحقق من بريدك الإلكتروني</h1>
          <p className="mt-2 text-sm leading-7 text-muted-foreground">
            أرسلنا رابط تأكيد إلى{" "}
            <span className="font-bold text-foreground" dir="auto">{email}</span>
            . اضغط الرابط ثم عد لتسجيل الدخول.
          </p>
          <Button
            type="button"
            onClick={() => {
              setConfirmationSent(false);
              setMode("sign-in");
            }}
            className="cart-checkout-surface mt-6 h-12 rounded-xl px-8 font-black text-primary-foreground"
          >
            العودة لتسجيل الدخول
          </Button>
        </div>
      </section>
    );
  }

  return (
    <section className="px-4 pt-2 pb-28">
      <div className="text-center">
        <h1 className="text-[25px] font-black text-brand-wordmark">
          {mode === "sign-up"
            ? "إنشاء حساب جديد"
            : mode === "forgot"
            ? "استعادة كلمة المرور"
            : "مرحباً بك في سنتري"}
        </h1>
        <p className="mt-1 text-xs leading-6 text-muted-foreground">
          {mode === "sign-up"
            ? "أنشئ حسابك لحفظ طلباتك ومفضلتك وبيانات التوصيل."
            : mode === "forgot"
            ? "أدخل بريدك لنرسل لك رابط تعيين كلمة مرور جديدة."
            : "سجّل الدخول للوصول إلى حسابك وطلباتك المحفوظة."}
        </p>
      </div>

      {mode !== "forgot" ? (
        <div className="mt-5 grid grid-cols-2 rounded-2xl bg-surface-subtle p-1.5" role="tablist" aria-label="نوع المصادقة">
          <Button
            variant="store"
            size="store"
            type="button"
            role="tab"
            aria-selected={mode === "sign-in"}
            onClick={() => setMode("sign-in")}
            className={`h-10 rounded-xl text-sm font-black ${mode === "sign-in" ? "bg-surface text-primary imported-shadow-3" : "text-muted-foreground"}`}
          >
            تسجيل الدخول
          </Button>
          <Button
            variant="store"
            size="store"
            type="button"
            role="tab"
            aria-selected={mode === "sign-up"}
            onClick={() => setMode("sign-up")}
            className={`h-10 rounded-xl text-sm font-black ${mode === "sign-up" ? "bg-surface text-primary imported-shadow-3" : "text-muted-foreground"}`}
          >
            حساب جديد
          </Button>
        </div>
      ) : null}

      <div className="product-card-surface mt-4 rounded-[24px] p-4">
        <form onSubmit={handleSubmit} className="space-y-3" noValidate>
          {mode === "sign-up" ? (
            <>
              <label className="block text-xs font-bold text-foreground">
                الاسم الكامل
                <div className="relative mt-1.5">
                  <UserRound className="absolute top-3.5 right-3 h-5 w-5 text-muted-foreground" aria-hidden="true" />
                  <Input
                    required
                    autoComplete="name"
                    value={fullName}
                    onChange={(event) => handleChange("fullName", event.target.value)}
                    onBlur={(event) => handleBlur("fullName", event.target.value)}
                    className={`h-12 rounded-xl bg-surface-subtle pr-11 ${errors.fullName && touched.fullName ? "border-border-focus focus:border-ring focus:ring-1 focus:ring-ring" : ""}`}
                    placeholder="اكتب اسمك"
                    aria-invalid={errors.fullName && touched.fullName ? "true" : "false"}
                    aria-describedby={errors.fullName && touched.fullName ? "fullName-error" : undefined}
                  />
                  {errors.fullName && touched.fullName && (
                    <p id="fullName-error" role="alert" className="mt-1 text-xs text-red-600 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {errors.fullName}
                    </p>
                  )}
                </div>
              </label>
              <label className="block text-xs font-bold text-foreground">
                رقم الجوال
                <div className="relative mt-1.5">
                  <Phone className="absolute top-3.5 right-3 h-5 w-5 text-muted-foreground" aria-hidden="true" />
                  <Input
                    required
                    autoComplete="tel"
                    inputMode="tel"
                    value={phone}
                    onChange={(event) => handleChange("phone", event.target.value)}
                    onBlur={(event) => handleBlur("phone", event.target.value)}
                    className={`h-12 rounded-xl bg-surface-subtle pr-11 ${errors.phone && touched.phone ? "border-border-focus focus:border-ring focus:ring-1 focus:ring-ring" : ""}`}
                    placeholder="7XXXXXXXX"
                    dir="ltr"
                    aria-invalid={errors.phone && touched.phone ? "true" : "false"}
                    aria-describedby={errors.phone && touched.phone ? "phone-error" : undefined}
                  />
                  {errors.phone && touched.phone && (
                    <p id="phone-error" role="alert" className="mt-1 text-xs text-red-600 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {errors.phone}
                    </p>
                  )}
                </div>
              </label>
            </>
          ) : null}

          <label className="block text-xs font-bold text-foreground">
            البريد الإلكتروني
            <div className="relative mt-1.5">
              <Mail className="absolute top-3.5 right-3 h-5 w-5 text-muted-foreground" aria-hidden="true" />
              <Input
                required
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => handleChange("email", event.target.value)}
                onBlur={(event) => handleBlur("email", event.target.value)}
                className={`h-12 rounded-xl bg-surface-subtle pr-11 ${errors.email && touched.email ? "border-border-focus focus:border-ring focus:ring-1 focus:ring-ring" : ""}`}
                placeholder="name@example.com"
                dir="ltr"
                aria-invalid={errors.email && touched.email ? "true" : "false"}
                aria-describedby={errors.email && touched.email ? "email-error" : undefined}
              />
              {errors.email && touched.email && (
                <p id="email-error" role="alert" className="mt-1 text-xs text-red-600 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" />
                  {errors.email}
                </p>
              )}
            </div>
          </label>

          {mode !== "forgot" ? (
            <label className="block text-xs font-bold text-foreground">
              كلمة المرور
              <div className="relative mt-1.5">
                <LockKeyhole className="absolute top-3.5 right-3 h-5 w-5 text-muted-foreground" aria-hidden="true" />
                <Input
                  required
                  minLength={PASSWORD_MIN_LENGTH}
                  maxLength={PASSWORD_MAX_LENGTH}
                  type={showPassword ? "text" : "password"}
                  autoComplete={mode === "sign-up" ? "new-password" : "current-password"}
                  value={password}
                  onChange={(event) => handleChange("password", event.target.value)}
                  onBlur={(event) => handleBlur("password", event.target.value)}
                  className={`h-12 rounded-xl bg-surface-subtle px-11 ${errors.password && touched.password ? "border-border-focus focus:border-ring focus:ring-1 focus:ring-ring" : ""}`}
                  placeholder={`${PASSWORD_MIN_LENGTH} حرفًا على الأقل`}
                  dir="ltr"
                  aria-invalid={errors.password && touched.password ? "true" : "false"}
                  aria-describedby={errors.password && touched.password ? "password-error" : "password-hint"}
                />
                <Button
                  variant="store"
                  size="store"
                  type="button"
                  aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute top-2 left-2 flex h-8 w-8 items-center justify-center text-muted-foreground"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </Button>
              </div>
              {errors.password && touched.password && (
                <p id="password-error" role="alert" className="mt-1 text-xs text-red-600 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" />
                  {errors.password}
                </p>
              )}
              <PasswordStrengthMeter password={password} />
              <p id="password-hint" className="mt-1 text-xs text-muted-foreground">
                استخدم مزيجاً من الأحرف الكبيرة والصغيرة والأرقام والرموز الخاصة
              </p>
            </label>
          ) : null}

          {mode === "sign-in" ? (
            <div className="text-left">
              <Button
                variant="store"
                size="store"
                type="button"
                onClick={() => {
                  setMode("forgot");
                  setResetSent(false);
                }}
                className="text-xs font-bold text-primary"
              >
                نسيت كلمة المرور؟
              </Button>
            </div>
          ) : null}

          {resetSent && mode === "forgot" ? (
            <p className="rounded-xl bg-primary-soft p-3 text-xs font-bold leading-6 text-primary flex items-center gap-2">
              <Shield className="h-4 w-4" />
              تم إرسال الرابط. راجع بريدك الإلكتروني ومجلد الرسائل غير المرغوبة.
            </p>
          ) : null}

          <Button
            disabled={busy}
            type="submit"
            className="cart-checkout-surface h-12 w-full rounded-xl text-sm font-black text-primary-foreground flex items-center justify-center gap-2"
          >
            {busy ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                جارٍ التنفيذ...
              </>
            ) : mode === "sign-up"
            ? "إنشاء الحساب"
            : mode === "forgot"
            ? "إرسال رابط الاستعادة"
            : "تسجيل الدخول"}
          </Button>
        </form>

        {mode === "forgot" ? (
          <Button
            variant="store"
            size="store"
            type="button"
            onClick={() => setMode("sign-in")}
            className="mx-auto mt-4 flex items-center gap-1 text-xs font-bold text-muted-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            العودة لتسجيل الدخول
          </Button>
        ) : (
          <>
            <div className="my-4 flex items-center gap-3 text-[11px] font-semibold text-muted-foreground" role="separator" aria-label="أو المتابعة باستخدام">
              <span className="h-px flex-1 bg-border" />
              <span>أو المتابعة باستخدام</span>
              <span className="h-px flex-1 bg-border" />
            </div>
            <div className="space-y-2.5">
              <GoogleSignInButton onClick={() => void handleSocial("google")} disabled={busy} />
            </div>
          </>
        )}
      </div>

      <p className="mt-4 text-center text-[11px] leading-6 text-muted-foreground">
        بمتابعتك أنت توافق على{" "}
        <Link to="/terms" className="font-bold text-primary underline underline-offset-2">
          الشروط والأحكام
        </Link>{" "}
        و
        <Link to="/privacy" className="font-bold text-primary underline underline-offset-2">
          سياسة الخصوصية
        </Link>
        .
      </p>
    </section>
  );
}