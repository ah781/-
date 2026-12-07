import { isValidPhone } from "@/lib/location";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ChevronLeft,
  FileText,
  Fingerprint,
  Globe2,
  Headphones,
  Languages,
  LockKeyhole,
  LogOut,
  Moon,
  Share2,
  ShieldCheck,
  Sun,
  Trash2,
  UserRoundPen,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useAuth } from "@/context/auth";
import { AuthView } from "@/components/suntree/AuthView";
import { getAuthErrorMessage } from "@/lib/auth-errors";

type AccountDialog = "profile" | "password" | "language" | "terms" | "privacy" | null;
type ConfirmAction = "sign-out" | "delete" | null;

function AccountRow({
  label,
  icon: Icon,
  onClick,
  danger = false,
  trailing,
  disabled = false,
}: {
  label: string;
  icon: LucideIcon;
  onClick?: () => void;
  danger?: boolean;
  trailing?: ReactNode;
  disabled?: boolean;
}) {
  return (
    <Button
      variant="store"
      size="store"
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="account-settings-row group"
    >
      <span className="flex min-w-0 items-center gap-3">
        <Icon
          className={`h-[23px] w-[23px] shrink-0 ${danger ? "text-danger-foreground" : "text-primary"}`}
          strokeWidth={2}
        />
        <span
          className={`truncate text-[15px] font-black ${danger ? "text-danger-foreground" : "text-foreground"}`}
        >
          {label}
        </span>
      </span>
      <span className="flex shrink-0 items-center gap-2">
        {trailing}
        <ChevronLeft
          className="h-5 w-5 text-muted-foreground transition-transform group-hover:-translate-x-0.5"
          strokeWidth={1.8}
        />
      </span>
    </Button>
  );
}

function AccountGroup({ children }: { children: ReactNode }) {
  return <div className="account-settings-group divide-y divide-border/80">{children}</div>;
}

export function AccountView() {
  const {
    user,
    profile,
    loading,
    profileLoading,
    updateProfile,
    updatePassword,
    signOut,
    deleteAccount,
  } = useAuth();
  const [dialog, setDialog] = useState<AccountDialog>(null);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction>(null);
  const [busy, setBusy] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");

  const navigate = useNavigate();

  useEffect(() => {
    setDarkMode(document.documentElement.classList.contains("dark"));
  }, []);

  const openProfileDialog = () => {
    setFullName(profile?.full_name ?? "");
    setPhone(profile?.phone ?? "");
    setCity(profile?.city ?? "");
    setAddress(profile?.address ?? "");
    setDialog("profile");
  };

  const closeDialog = () => {
    if (!busy) setDialog(null);
  };

  const handleProfileSave = async (event: FormEvent) => {
    event.preventDefault();
    if (!isValidPhone(phone)) { toast.error("يجب أن يبدأ رقم الهاتف بـ 7 ويتكوّن من 9 أرقام."); return; }
    setBusy(true);
    try {
      await updateProfile({ fullName, phone, city, address });
      toast.success("تم حفظ بيانات حسابك");
      setDialog(null);
    } catch (error) {
      toast.error(getAuthErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const handlePasswordSave = async (event: FormEvent) => {
    event.preventDefault();
    if (newPassword.length < 8) {
      toast.error("كلمة المرور الجديدة يجب أن تكون 12 حرفًا على الأقل");
      return;
    }
    if (newPassword !== passwordConfirmation) {
      toast.error("كلمتا المرور الجديدتان غير متطابقتين");
      return;
    }
    setBusy(true);
    try {
      await updatePassword(newPassword, currentPassword);
      setCurrentPassword("");
      setNewPassword("");
      setPasswordConfirmation("");
      setDialog(null);
      toast.success("تم تغيير كلمة المرور بنجاح");
    } catch (error) {
      toast.error(getAuthErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const handleShare = async () => {
    const shareData = {
      title: "سنتري SUNTREE",
      text: "تصفح قواطع سنتري ومستلزمات الطاقة والإنارة.",
      url: window.location.origin,
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(window.location.origin);
        toast.success("تم نسخ رابط المتجر");
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      toast.error("تعذر مشاركة الرابط");
    }
  };

  const handleTheme = () => {
    const next = !darkMode;
    setDarkMode(next);
    document.documentElement.classList.toggle("dark", next);
    window.localStorage.setItem("suntree-theme", next ? "dark" : "light");
    toast.success(next ? "تم تفعيل المظهر الداكن" : "تم تفعيل المظهر الفاتح");
  };

  const handleConfirm = async () => {
    setBusy(true);
    try {
      if (confirmAction === "sign-out") {
        await signOut();
        toast.success("تم تسجيل الخروج");
      } else if (confirmAction === "delete") {
        await deleteAccount();
        toast.success("تم حذف الحساب وبياناته");
      }
      setConfirmAction(null);
    } catch (error) {
      toast.error(getAuthErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <section
        className="flex min-h-[55vh] items-center justify-center px-4 pb-28"
        aria-label="جارٍ تحميل الحساب"
      >
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-primary-soft border-t-primary" />
      </section>
    );
  }

  if (!user) return <AuthView />;

  const displayName = profile?.full_name.trim() || "عميل سنتري";

  return (
    <>
      <section className="px-4 pt-1 pb-28">
        <div className="mb-4 text-center">
          <h1 className="text-[25px] font-black text-brand-wordmark">الحساب والإعدادات</h1>
          <p className="mt-1 truncate text-xs font-bold text-foreground">{displayName}</p>
          <p className="mt-0.5 truncate text-[11px] text-muted-foreground" dir="auto">
            {user.email}
          </p>
        </div>

        <AccountGroup>
          <AccountRow
            label="تعديل الحساب"
            icon={UserRoundPen}
            disabled={profileLoading}
            onClick={openProfileDialog}
          />
          <AccountRow
            label="تغيير كلمة المرور"
            icon={LockKeyhole}
            onClick={() => setDialog("password")}
          />
          <AccountRow
            label="تفعيل البصمة لتسجيل الدخول"
            icon={Fingerprint}
            disabled
            trailing={
              <span className="flex items-center gap-2">
                <span className="text-[10px] font-bold text-muted-foreground">قريباً</span>
                <Switch
                  checked={false}
                  disabled
                  aria-label="تسجيل الدخول بالبصمة غير متاح حالياً"
                />
              </span>
            }
          />
        </AccountGroup>

        <div className="h-3" />
        <AccountGroup>
          <AccountRow
            label="تواصل معنا"
            icon={Headphones}
            onClick={() => void navigate({ to: "/contact" })}
            trailing={
              <span className="font-latin flex h-6 min-w-6 items-center justify-center rounded-lg bg-primary px-1.5 text-[11px] font-black text-primary-foreground">
                24
              </span>
            }
          />
          <AccountRow label="مشاركة التطبيق" icon={Share2} onClick={() => void handleShare()} />
          <AccountRow
            label="اللغة"
            icon={Globe2}
            onClick={() => setDialog("language")}
            trailing={<span className="text-[11px] font-bold text-muted-foreground">العربية</span>}
          />
          <AccountRow
            label="المظهر"
            icon={darkMode ? Moon : Sun}
            onClick={handleTheme}
            trailing={
              <span className="text-[11px] font-bold text-muted-foreground">
                {darkMode ? "داكن" : "فاتح"}
              </span>
            }
          />
        </AccountGroup>

        <div className="h-3" />
        <AccountGroup>
          <AccountRow label="الشروط والأحكام" icon={FileText} onClick={() => setDialog("terms")} />
          <AccountRow
            label="سياسة الخصوصية"
            icon={ShieldCheck}
            onClick={() => setDialog("privacy")}
          />
        </AccountGroup>

        <div className="h-3" />
        <AccountGroup>
          <AccountRow
            label="تسجيل الخروج"
            icon={LogOut}
            onClick={() => setConfirmAction("sign-out")}
          />
          <AccountRow
            label="حذف الحساب"
            icon={Trash2}
            danger
            onClick={() => setConfirmAction("delete")}
          />
        </AccountGroup>

        <p className="mt-5 text-center text-[12px] font-semibold text-muted-foreground">
          الإصدار <span className="font-latin">1.1.5</span>
        </p>
      </section>

      <Dialog
        open={dialog === "profile"}
        onOpenChange={(open) => {
          if (!open) closeDialog();
        }}
      >
        <DialogContent className="account-dialog" dir="rtl">
          <DialogHeader className="text-right">
            <DialogTitle className="text-xl font-black text-primary">تعديل الحساب</DialogTitle>
            <DialogDescription>حدّث بياناتك وعنوان التوصيل المحفوظ في حسابك.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleProfileSave} className="space-y-3">
            <label className="account-field">
              الاسم الكامل
              <Input
                required
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                className="mt-1.5 h-11 rounded-xl bg-surface-subtle"
              />
            </label>
            <label className="account-field">
              رقم الجوال
              <Input
                required
                inputMode="tel"
                autoComplete="tel"
                placeholder="7XXXXXXXX"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                className="mt-1.5 h-11 rounded-xl bg-surface-subtle"
                dir="ltr"
              />
            </label>
            <label className="account-field">
              المدينة
              <Input
                value={city}
                onChange={(event) => setCity(event.target.value)}
                className="mt-1.5 h-11 rounded-xl bg-surface-subtle"
                placeholder="مثال: الرياض"
              />
            </label>
            <label className="account-field">
              عنوان التوصيل
              <textarea
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                rows={3}
                className="mt-1.5 w-full resize-none rounded-xl border border-input bg-surface-subtle p-3 text-sm outline-none focus:ring-1 focus:ring-ring"
                placeholder="الحي، الشارع، رقم المبنى"
              />
            </label>
            <Button
              disabled={busy || profileLoading}
              type="submit"
              className="cart-checkout-surface h-12 w-full rounded-xl font-black text-primary-foreground"
            >
              {busy ? "جارٍ الحفظ..." : "حفظ التغييرات"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={dialog === "password"}
        onOpenChange={(open) => {
          if (!open) closeDialog();
        }}
      >
        <DialogContent className="account-dialog" dir="rtl">
          <DialogHeader className="text-right">
            <DialogTitle className="text-xl font-black text-primary">تغيير كلمة المرور</DialogTitle>
            <DialogDescription>أدخل كلمة المرور الحالية ثم اختر كلمة جديدة قوية.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handlePasswordSave} className="space-y-3">
            <label className="account-field">
              كلمة المرور الحالية
              <Input
                required
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                className="mt-1.5 h-11 rounded-xl bg-surface-subtle"
                dir="ltr"
              />
            </label>
            <label className="account-field">
              كلمة المرور الجديدة
              <Input
                required
                minLength={12}
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                className="mt-1.5 h-11 rounded-xl bg-surface-subtle"
                dir="ltr"
              />
            </label>
            <label className="account-field">
              تأكيد كلمة المرور الجديدة
              <Input
                required
                minLength={12}
                type="password"
                autoComplete="new-password"
                value={passwordConfirmation}
                onChange={(event) => setPasswordConfirmation(event.target.value)}
                className="mt-1.5 h-11 rounded-xl bg-surface-subtle"
                dir="ltr"
              />
            </label>
            <Button
              disabled={busy}
              type="submit"
              className="cart-checkout-surface h-12 w-full rounded-xl font-black text-primary-foreground"
            >
              {busy ? "جارٍ التغيير..." : "تغيير كلمة المرور"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={dialog === "language"}
        onOpenChange={(open) => {
          if (!open) closeDialog();
        }}
      >
        <DialogContent className="account-dialog" dir="rtl">
          <DialogHeader className="text-right">
            <DialogTitle className="text-xl font-black text-primary">لغة التطبيق</DialogTitle>
            <DialogDescription>اختر اللغة التي تفضل استخدامها.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <div className="flex items-center justify-between rounded-xl border border-primary bg-primary-soft p-3 text-sm font-black text-primary">
              <span className="flex items-center gap-2">
                <Languages className="h-5 w-5" /> العربية
              </span>
              <span className="text-xs">مفعّلة</span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-surface-subtle p-3 text-sm font-bold text-muted-foreground opacity-70">
              <span>English</span>
              <span className="text-xs">قريباً</span>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={dialog === "terms"}
        onOpenChange={(open) => {
          if (!open) closeDialog();
        }}
      >
        <DialogContent className="account-dialog" dir="rtl">
          <DialogHeader className="text-right">
            <DialogTitle className="text-xl font-black text-primary">الشروط والأحكام</DialogTitle>
            <DialogDescription>الشروط الأساسية لاستخدام متجر سنتري.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-sm leading-7 text-foreground">
            <p>
              • تُعرض مواصفات المنتجات وأسعارها كما هي موضحة في صفحة كل منتج، وقد تتغير التوفرات
              والأسعار عند تحديث الكتالوج.
            </p>
            <p>• الطلبات في هذه النسخة تجريبية، ولا يتم خصم أو تحويل أي مبلغ حقيقي عند تأكيدها.</p>
            <p>• يتحمل المستخدم مسؤولية صحة بيانات التوصيل ومعلومات الحساب التي يدخلها.</p>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={dialog === "privacy"}
        onOpenChange={(open) => {
          if (!open) closeDialog();
        }}
      >
        <DialogContent className="account-dialog" dir="rtl">
          <DialogHeader className="text-right">
            <DialogTitle className="text-xl font-black text-primary">سياسة الخصوصية</DialogTitle>
            <DialogDescription>كيف نتعامل مع بيانات حسابك.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-sm leading-7 text-foreground">
            <p>
              • نحفظ الاسم ورقم الجوال والعنوان والمفضلة والسلة والطلبات لتقديم تجربة حساب متكاملة.
            </p>
            <p>• بيانات حسابك خاصة بك، ولا يمكن للمستخدمين الآخرين الاطلاع عليها أو تعديلها.</p>
            <p>• عند حذف الحساب تُحذف بيانات الملف والسلة والمفضلة والطلبات المرتبطة به نهائياً.</p>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={confirmAction !== null}
        onOpenChange={(open) => {
          if (!open && !busy) setConfirmAction(null);
        }}
      >
        <AlertDialogContent className="account-dialog" dir="rtl">
          <AlertDialogHeader className="text-right">
            <AlertDialogTitle className="text-xl font-black text-foreground">
              {confirmAction === "delete" ? "حذف الحساب نهائياً؟" : "تسجيل الخروج؟"}
            </AlertDialogTitle>
            <AlertDialogDescription className="leading-7">
              {confirmAction === "delete"
                ? "سيتم حذف حسابك وملفك وسلتك ومفضلتك وسجل طلباتك نهائياً. لا يمكن التراجع عن هذا الإجراء."
                : "ستحتاج إلى تسجيل الدخول مجدداً للوصول إلى بيانات حسابك المحفوظة."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row gap-2 sm:justify-start sm:space-x-0">
            <AlertDialogAction
              disabled={busy}
              onClick={(event) => {
                event.preventDefault();
                void handleConfirm();
              }}
              className={`h-11 flex-1 rounded-xl font-black ${confirmAction === "delete" ? "bg-destructive text-destructive-foreground" : "cart-checkout-surface text-primary-foreground"}`}
            >
              {busy
                ? "جارٍ التنفيذ..."
                : confirmAction === "delete"
                  ? "نعم، احذف الحساب"
                  : "تسجيل الخروج"}
            </AlertDialogAction>
            <AlertDialogCancel disabled={busy} className="mt-0 h-11 flex-1 rounded-xl font-bold">
              إلغاء
            </AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
