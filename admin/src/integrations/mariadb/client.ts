import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
type Payload = Record<string, unknown>;
const api = "/api/admin/";
async function call(route: string, body: Payload) {
  try {
    const response = await fetch(api + route, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Suntree": "1" },
      body: JSON.stringify(body),
    });
    const value = await response.json();
    if (!response.ok) throw new Error(value.error ?? "تعذر الاتصال");
    return { data: value.data, error: null };
  } catch (error) {
    return {
      data: null,
      error: error instanceof Error ? error : new Error("تعذر الاتصال"),
    };
  }
}
class Table {
  private filters: Payload = {};
  private sort: [string, boolean][] = [];
  private args: Payload = { verb: "read" };
  constructor(private table: string) {}
  select(columns = "*") {
    this.args["columns"] = columns;
    return this;
  }
  eq(key: string, value: unknown) {
    this.filters[key] = value;
    return this;
  }
  order(key: string, opt?: { ascending: boolean }) {
    this.sort.push([key, opt?.ascending !== false]);
    return this;
  }
  update(body: Payload) {
    Object.assign(this.args, { verb: "update", body });
    return this;
  }
  insert(body: Payload) {
    Object.assign(this.args, { verb: "insert", body });
    return this;
  }
  upsert(body: Payload) {
    Object.assign(this.args, { verb: "upsert", body });
    return this;
  }
  delete() {
    this.args["verb"] = "delete";
    return this;
  }
  limit(limit: number) {
    this.args["limit"] = limit;
    return this;
  }
  range(start: number, end: number) {
    Object.assign(this.args, { offset: start, limit: end - start + 1 });
    return this;
  }
  or(filters: string) {
    this.args["search"] = filters.match(
      /^customer_name\.ilike\.\*([^*]*)\*/,
    )?.[1];
    return this;
  }
  gte(_key: string, value: string) {
    this.args["since"] = value;
    return this;
  }
  private async run() {
    const body = this.args["body"] as Payload | undefined;
    if (body) {
      const upload = async (value: unknown, variant = "") => {
        if (typeof value !== "string" || !value.startsWith("data:image/"))
          return value;
        const blob = await (await fetch(value)).blob();
        const r = await fetch(
          api + "media?table=" + encodeURIComponent(this.table) + (variant ? "&variant=" + encodeURIComponent(variant) : ""),
          {
            method: "POST",
            headers: { "X-Suntree": "1", "Content-Type": blob.type },
            body: blob,
          },
        );
        const result = await r.json();
        if (!r.ok) throw Error(result.error);
        return result.data;
      };
      try {
        if (Array.isArray(body["images"])) {
          const saved = [];
          for (const image of body["images"]) saved.push(await upload(image));
          body["images"] = saved;
        }
        for (const key of ["image_url", "banner_url", "logo", "logo_url"])
          if (key in body) body[key] = await upload(body[key], key === "banner_url" ? "banner" : "");
      } catch (error) {
        return { data: null, error };
      }
    }
    return call("query", {
      ...this.args,
      table: this.table,
      filters: this.filters,
      sort: this.sort,
    });
  }
  then(
    resolve: (result: unknown) => unknown,
    reject?: (err: unknown) => unknown,
  ) {
    return this.run().then(resolve, reject);
  }
  async maybeSingle() {
    const r = await this.run();
    return { ...r, data: r.data?.[0] ?? null };
  }
  async single() {
    const r = await this.maybeSingle();
    return r.data
      ? r
      : { ...r, error: r.error ?? new Error("تعذر العثور على السجل") };
  }
}
type Listener = (event: string, session: { user: User } | null) => void;
const listeners = new Set<Listener>();
function notify(event: string, user: User | null) {
  listeners.forEach((fn) => fn(event, user ? { user } : null));
}
let confirmation: Promise<Awaited<ReturnType<typeof call>>> | undefined;
async function getUser() {
  const verify = new URLSearchParams(location.hash.slice(1)).get("verify");
  if (verify) {
    confirmation ??= call("auth", { name: "verify", token: verify });
    const result = await confirmation;
    if (!result.error)
      history.replaceState(null, "", location.pathname + location.search);
    else return { data: { user: null }, error: result.error };
  }
  const r = await call("auth", { name: "session" });
  return { ...r, data: { user: r.data } };
}
export async function googleLogin() {
  const r = await call("auth", { name: "google" });
  if (r.error) throw r.error;
  location.assign(r.data);
  return "redirected" as const;
}
export async function deleteLocalAccount() {
  const r = await call("auth", { name: "delete" });
  if (r.error) throw r.error;
  notify("SIGNED_OUT", null);
}
const client = {
  from: (table: string) => new Table(table),
  rpc: (name: string, args: Payload = {}) => call("rpc", { name, args }),
  auth: {
    getUser,
    async getSession() {
      const r = await getUser();
      return {
        ...r,
        data: { session: r.data.user ? { user: r.data.user } : null },
      };
    },
    onAuthStateChange(fn: Listener) {
      listeners.add(fn);
      return {
        data: { subscription: { unsubscribe: () => listeners.delete(fn) } },
      };
    },
    async signInWithPassword(args: Payload) {
      const r = await call("auth", { name: "login", ...args });
      if (!r.error) notify("SIGNED_IN", r.data);
      return r;
    },
    async signUp(args: {
      email: string;
      password: string;
      options: { data: Payload };
    }) {
      const r = await call("auth", {
        name: "signup",
        email: args.email,
        password: args.password,
        ...args.options.data,
      });
      return { ...r, data: { session: null } };
    },
    resetPasswordForEmail: (email: string) =>
      call("auth", { name: "forgot", email }),
    async updateUser(args: Payload) {
      const token = new URLSearchParams(location.hash.slice(1)).get("reset");
      const r = await call("auth", { name: "password", ...args, token });
      if (!r.error) {
        history.replaceState(null, "", location.pathname);
        notify("USER_UPDATED", r.data);
      }
      return r;
    },
    async signOut() {
      const r = await call("auth", { name: "logout" });
      if (!r.error) notify("SIGNED_OUT", null);
      return r;
    },
  },
  storage: {
    from: (bucket: string) => ({
      async upload(path: string, file: File) {
        try {
          if (bucket !== "receipts") throw Error("حاوية غير متاحة");
          const r = await fetch(
            api + "upload?path=" + encodeURIComponent(path),
            {
              method: "POST",
              headers: { "X-Suntree": "1", "Content-Type": file.type },
              body: file,
            },
          );
          const value = await r.json();
          if (!r.ok) throw Error(value.error);
          return { data: value.data, error: null };
        } catch (error) {
          return { data: null, error };
        }
      },
      async createSignedUrl(path: string) {
        return {
          data: { signedUrl: api + "receipt?path=" + encodeURIComponent(path) },
          error: null,
        };
      },
    }),
  },
};
// Retain the existing page types during the database transition.
export const supabase = client as unknown as SupabaseClient<Database>;
