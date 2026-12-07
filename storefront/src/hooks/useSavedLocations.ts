import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/mariadb/client";
import type { SavedLocation } from "@/lib/location";

const LOCAL_KEY = "suntree-saved-locations-v1";

export interface NewLocationDraft {
  name: string;
  address: string;
  city: string;
  phone: string;
  lat: number;
  lng: number;
}

function readLocal(): { items: SavedLocation[]; selectedId: string | null } {
  try {
    const raw = window.localStorage.getItem(LOCAL_KEY);
    if (!raw) return { items: [], selectedId: null };
    const parsed = JSON.parse(raw) as { items?: SavedLocation[]; selectedId?: string | null };
    const items = Array.isArray(parsed.items) ? parsed.items : [];
    const selectedId =
      typeof parsed.selectedId === "string" ? parsed.selectedId : (items[0]?.id ?? null);
    return { items, selectedId };
  } catch {
    return { items: [], selectedId: null };
  }
}

function writeLocal(items: SavedLocation[], selectedId: string | null) {
  try {
    window.localStorage.setItem(LOCAL_KEY, JSON.stringify({ items, selectedId }));
  } catch {
    // Ignore storage quota errors in restricted browsing contexts.
  }
}

export function useSavedLocations(userId: string | null) {
  const [locations, setLocations] = useState<SavedLocation[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    if (!userId) {
      const local = readLocal();
      setLocations(local.items);
      setSelectedId(local.selectedId);
      setLoading(false);
      return () => {
        active = false;
      };
    }

    setLoading(true);
    void supabase
      .from("delivery_addresses")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (!active) return;
        if (error || !data) {
          setLocations([]);
          setSelectedId(null);
          setLoading(false);
          return;
        }
        const mapped: SavedLocation[] = data.map((row) => ({
          id: row.id,
          name: row.name,
          address: row.address,
          city: row.city,
          phone: row.phone,
          lat: row.lat,
          lng: row.lng,
          isDefault: row.is_default,
        }));
        setLocations(mapped);
        const def = mapped.find((item) => item.isDefault) ?? mapped[0];
        setSelectedId(def?.id ?? null);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [userId]);

  const addLocation = useCallback(
    async (draft: NewLocationDraft): Promise<SavedLocation> => {
      setSaving(true);
      try {
        if (!userId) {
          const created: SavedLocation = {
            id: `loc-${Date.now()}`,
            ...draft,
            isDefault: true,
          };
          setLocations((prev) => {
            const next = [created, ...prev.map((item) => ({ ...item, isDefault: false }))];
            writeLocal(next, created.id);
            return next;
          });
          setSelectedId(created.id);
          return created;
        }

        await supabase
          .from("delivery_addresses")
          .update({ is_default: false })
          .eq("user_id", userId);

        const { data, error } = await supabase
          .from("delivery_addresses")
          .insert({
            user_id: userId,
            name: draft.name,
            address: draft.address,
            city: draft.city,
            phone: draft.phone,
            lat: draft.lat,
            lng: draft.lng,
            is_default: true,
          })
          .select("*")
          .single();

        if (error || !data) throw error ?? new Error("Failed to save location");

        const created: SavedLocation = {
          id: data.id,
          name: data.name,
          address: data.address,
          city: data.city,
          phone: data.phone,
          lat: data.lat,
          lng: data.lng,
          isDefault: data.is_default,
        };
        setLocations((prev) => [created, ...prev.map((item) => ({ ...item, isDefault: false }))]);
        setSelectedId(created.id);
        return created;
      } finally {
        setSaving(false);
      }
    },
    [userId],
  );

  const selectLocation = useCallback(
    async (id: string) => {
      setSelectedId(id);
      setLocations((prev) => {
        const next = prev.map((item) => ({ ...item, isDefault: item.id === id }));
        if (!userId) writeLocal(next, id);
        return next;
      });
      if (userId) {
        await supabase
          .from("delivery_addresses")
          .update({ is_default: false })
          .eq("user_id", userId);
        await supabase
          .from("delivery_addresses")
          .update({ is_default: true })
          .eq("id", id)
          .eq("user_id", userId);
      }
    },
    [userId],
  );

  const deleteLocation = useCallback(
    async (id: string) => {
      if (userId) {
        const { error } = await supabase
          .from("delivery_addresses")
          .delete()
          .eq("id", id)
          .eq("user_id", userId);
        if (error) throw error;
      }
      setLocations((prev) => {
        const next = prev.filter((item) => item.id !== id);
        const nextSelected = selectedId === id ? (next[0]?.id ?? null) : selectedId;
        setSelectedId(nextSelected);
        if (!userId) writeLocal(next, nextSelected);
        return next;
      });
    },
    [selectedId, userId],
  );

  const selectedLocation = locations.find((item) => item.id === selectedId) ?? locations[0] ?? null;

  return {
    locations,
    selectedLocation,
    loading,
    saving,
    addLocation,
    selectLocation,
    deleteLocation,
  };
}
