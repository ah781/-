import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/mariadb/client";
import type { Tables } from "@/integrations/supabase/types";
import {googleLogin,deleteLocalAccount} from "@/integrations/mariadb/client";


export type CustomerProfile = Tables<"profiles">;
export type SocialProvider = "google";

type SignUpInput = {
  fullName: string;
  phone: string;
  email: string;
  password: string;
};

type ProfileInput = {
  fullName: string;
  phone: string;
  city: string;
  address: string;
};

type DeliveryLocationInput = {
  address: string;
  city: string;
  lat: number;
  lng: number;
};

interface AuthContextValue {
  user: User | null;
  profile: CustomerProfile | null;
  loading: boolean;
  profileLoading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (input: SignUpInput) => Promise<"confirmation" | "signed-in">;
  signInWithProvider: (provider: SocialProvider) => Promise<"redirected" | "signed-in">;
  resetPassword: (email: string) => Promise<void>;
  updatePassword: (password: string, currentPassword?: string) => Promise<void>;
  updateProfile: (input: ProfileInput) => Promise<void>;
  updateDeliveryLocation: (input: DeliveryLocationInput) => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);
  const queryClient = useQueryClient();
  const router = useRouter();
  const navigate = useNavigate();

  useEffect(() => {
    if (import.meta.env['VITE_STOREFRONT_DEMO'] === "1") { setLoading(false); return; }
    let active = true;

    void supabase.auth.getUser().then(({ data, error }) => {
      if (!active) return;
      setUser(error ? null : data.user);
      setLoading(false);
      if (data.user && window.sessionStorage.getItem("suntree-oauth-return") === "account") {
        window.sessionStorage.removeItem("suntree-oauth-return");
        void navigate({ to: "/", search: { tab: "account" } });
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      setUser(session?.user ?? null);
      setLoading(false);
      void router.invalidate();
      if (event !== "SIGNED_OUT") {
        void queryClient.invalidateQueries();
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [navigate, queryClient, router]);

  useEffect(() => {
    let active = true;

    if (!user) {
      setProfile(null);
      setProfileLoading(false);
      return () => {
        active = false;
      };
    }

    setProfileLoading(true);
    void supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle()
      .then(async ({ data, error }) => {
        if (!active) return;
        if (error) {
          setProfile(null);
          setProfileLoading(false);
          return;
        }

        if (data) {
          setProfile(data);
          setProfileLoading(false);
          return;
        }

        const fallbackName =
          typeof user.user_metadata["full_name"] === "string"
            ? user.user_metadata["full_name"]
            : "";
        const fallbackPhone =
          typeof user.user_metadata["phone"] === "string" ? user.user_metadata["phone"] : "";
        const { data: inserted } = await supabase
          .from("profiles")
          .insert({ id: user.id, full_name: fallbackName, phone: fallbackPhone })
          .select("*")
          .maybeSingle();
        if (!active) return;
        setProfile(inserted ?? null);
        setProfileLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user]);

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw error;
  }, []);

  const signUp = useCallback(async (input: SignUpInput) => {
    const { data, error } = await supabase.auth.signUp({
      email: input.email.trim(),
      password: input.password,
      options: {
        emailRedirectTo: window.location.origin,
        data: { full_name: input.fullName.trim(), phone: input.phone.trim() },
      },
    });
    if (error) throw error;
    return data.session ? "signed-in" : "confirmation";
  }, []);

  const signInWithProvider = useCallback(googleLogin, []);

  const resetPassword = useCallback(async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) throw error;
  }, []);

  const updatePassword = useCallback(async (password: string, currentPassword?: string) => {
    const { error } = await supabase.auth.updateUser(
      currentPassword === undefined
        ? { password }
        : { password, current_password: currentPassword },
    );
    if (error) throw error;
  }, []);

  const updateProfile = useCallback(
    async (input: ProfileInput) => {
      if (!user) throw new Error("سجّل الدخول أولاً.");
      const { data, error } = await supabase
        .from("profiles")
        .update({
          full_name: input.fullName.trim(),
          phone: input.phone.trim(),
          city: input.city.trim(),
          address: input.address.trim(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", user.id)
        .select("*")
        .single();
      if (error) throw error;
      setProfile(data);
    },
    [user],
  );

  const updateDeliveryLocation = useCallback(
    async (input: DeliveryLocationInput) => {
      if (!user) throw new Error("سجّل الدخول أولاّ.");
      const { data, error } = await supabase
        .from("profiles")
        .update({
          address: input.address.trim(),
          city: input.city.trim(),
          lat: input.lat,
          lng: input.lng,
          updated_at: new Date().toISOString(),
        })
        .eq("id", user.id)
        .select("*")
        .single();
      if (error) throw error;
      setProfile(data);
    },
    [user],
  );

  const clearPrivateCache = useCallback(async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
  }, [queryClient]);

  const signOut = useCallback(async () => {
    await clearPrivateCache();
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    setUser(null);
    setProfile(null);
    await navigate({ to: "/auth", replace: true });
  }, [clearPrivateCache, navigate]);

  const deleteAccount = useCallback(async () => {
    await deleteLocalAccount();
    await clearPrivateCache();
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
    await navigate({ to: "/auth", replace: true });
  }, [clearPrivateCache, navigate]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      loading,
      profileLoading,
      signIn,
      signUp,
      signInWithProvider,
      resetPassword,
      updatePassword,
      updateProfile,
      updateDeliveryLocation,
      signOut,
      deleteAccount,
    }),
    [
      user,
      profile,
      loading,
      profileLoading,
      signIn,
      signUp,
      signInWithProvider,
      resetPassword,
      updatePassword,
      updateProfile,
      updateDeliveryLocation,
      signOut,
      deleteAccount,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
