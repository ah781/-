import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useRouterState } from "@tanstack/react-router";
import { supabase } from "@/integrations/mariadb/client";

type Access = {
  status: "loading" | "login" | "denied" | "error" | "ready";
  admin?: boolean;
  permissions?: string[];
};
const routePermissions: Record<string, string> = {
  "/settings":"settings", "/employees":"employees",
  "/products": "products",
  "/categories": "categories",
  "/banners": "banners",
  "/orders": "orders",
  "/receipts": "receipts",
  "/backups": "backup",
  "/inventory": "inventory",
  "/banks": "banks",
  "/reports": "reports",
};

// Presentation gate only. Database RLS is the security boundary and must be fixed separately.
export function AdminAccess({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname }).replace(/^\/admin(?=\/|$)/, "") || "/";
  const [access, setAccess] = useState<Access>({ status: "loading" });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let alive = true;
    let generation = 0;
    async function refresh() {
      const current = ++generation;
      try {
        const { data, error } = await supabase.auth.getUser();
        if (!alive || current !== generation) return;
        if (error || !data.user) {
          setAccess({ status: "login" });
          return;
        }
        const userId = data.user.id;
        const [roles, permissions] = await Promise.all([
          supabase.from("user_roles").select("role").eq("user_id", userId),
          supabase.from("staff_permissions").select("permission").eq("user_id", userId),
        ]);
        if (!alive || current !== generation) return;
        if (roles.error || permissions.error) {
          setAccess({ status: "error" });
          return;
        }
        const admin = roles.data?.some((row) => row.role === "admin") ?? false;
        const staff = roles.data?.some((row) => row.role === "staff") ?? false;
        setAccess(
          admin || staff
            ? {
                status: "ready",
                admin,
                permissions: permissions.data?.map((row) => row.permission) ?? [],
              }
            : { status: "denied" },
        );
      } catch {
        if (alive && current === generation) setAccess({ status: "error" });
      }
    }
    void refresh();
    try {
      const { data } = supabase.auth.onAuthStateChange(() => {
        generation++;
        setAccess({ status: "loading" });
        setTimeout(() => {
          if (alive) void refresh();
        }, 0);
      });
      return () => {
        alive = false;
        generation++;
        data.subscription.unsubscribe();
      };
    } catch {
      alive = false;
      setAccess({ status: "error" });
      return;
    }
  }, []);
  const login = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) setMessage("تعذر تسجيل الدخول. تحقق من البيانات وحاول مجدداً.");
    } catch {
      setMessage("تعذر الاتصال بخدمة تسجيل الدخول.");
    } finally {
      setBusy(false);
    }
  };
  const logout = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) setMessage("تعذر تسجيل الخروج. حاول مجدداً.");
    } catch {
      setMessage("تعذر الاتصال بخدمة تسجيل الدخول.");
    }
  };
  if (access.status === "loading")
    return (
      <main dir="rtl" className="p-8 text-center">
        جارٍ التحقق من الحساب…
      </main>
    );
  if (access.status !== "ready")
    return (
      <main dir="rtl" className="min-h-screen bg-background p-5 flex items-center justify-center">
        <section className="w-full max-w-md rounded-2xl border bg-card p-6 shadow-sm">
          <h1 className="text-2xl font-bold text-primary">سنتري | لوحة الإدارة</h1>
          {access.status === "login" ? (
            <form className="mt-5 grid gap-4" onSubmit={login}>
              <p>سجّل الدخول بحساب إداري موجود.</p>
              <label className="grid gap-1">
                البريد الإلكتروني
                <input
                  className="rounded-lg border bg-background p-3"
                  type="email"
                  dir="ltr"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
              <label className="grid gap-1">
                كلمة المرور
                <input
                  className="rounded-lg border bg-background p-3"
                  type="password"
                  dir="ltr"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </label>
              <button
                className="rounded-lg bg-primary p-3 font-bold text-primary-foreground disabled:opacity-50"
                disabled={busy}
              >
                {busy ? "جارٍ الدخول…" : "تسجيل الدخول"}
              </button>
            </form>
          ) : (
            <div className="mt-5 grid gap-4">
              <p>
                {access.status === "denied"
                  ? "هذا الحساب لا يملك دوراً إدارياً. تواصل مع مالك المتجر."
                  : "تعذر التحقق من الصلاحيات أو الاتصال بقاعدة البيانات."}
              </p>
              <button className="rounded-lg border p-3" onClick={() => void logout()}>
                تسجيل الخروج
              </button>
            </div>
          )}
          {message && (
            <p role="alert" className="mt-4 text-destructive">
              {message}
            </p>
          )}
        </section>
      </main>
    );
  const required = Object.entries(routePermissions).find(
    ([path]) => pathname === path || pathname.startsWith(path + "/"),
  )?.[1];
  if (
    required &&
    !access.admin &&
    !access.permissions?.includes(required) &&
    !(required === "orders" && access.permissions?.includes("receipts"))
  )
    return (
      <main dir="rtl" className="p-8">
        <h1 className="text-xl font-bold">لا تملك صلاحية هذه الصفحة</h1>
        <a href="/admin/more" className="mt-4 inline-block underline">
          أقسام الإدارة
        </a>
      </main>
    );
  return <>{children}</>;
}
