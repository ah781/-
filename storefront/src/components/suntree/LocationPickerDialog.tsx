import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowRight,
  Briefcase,
  Check,
  Crosshair,
  ExternalLink,
  Home,
  Loader2,
  MapPin,
  Phone,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DeliveryMap } from "@/components/suntree/DeliveryMap";
import type { NewLocationDraft } from "@/hooks/useSavedLocations";
import {
  buildGoogleMapsLink,
  isValidPhone,
  LOCATION_PRESETS,
  normalizePhone,
  parseLocationInput,
  reverseGeocode,
  type SavedLocation,
} from "@/lib/location";

interface LocationPickerDialogProps {
  open: boolean;
  locations: SavedLocation[];
  selectedId: string | null;
  defaultPhone: string;
  busy?: boolean;
  onClose: () => void;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  onAdd: (location: NewLocationDraft) => void;
}

function LocationIcon({ name }: { name: string }) {
  if (name === "المنزل") return <Home className="h-4 w-4" />;
  if (name === "العمل") return <Briefcase className="h-4 w-4" />;
  return <MapPin className="h-4 w-4" />;
}

export function LocationPickerDialog({
  open,
  locations,
  selectedId,
  defaultPhone,
  busy = false,
  onClose,
  onSelect,
  onDelete,
  onAdd,
}: LocationPickerDialogProps) {
  const [mode, setMode] = useState<"list" | "add">("list");
  const [preset, setPreset] = useState<(typeof LOCATION_PRESETS)[number]>("المنزل");
  const [customName, setCustomName] = useState("");
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null);
  const [label, setLabel] = useState("");
  const [city, setCity] = useState("");
  const [rawInput, setRawInput] = useState("");
  const [locating, setLocating] = useState(false);
  const [resolving, setResolving] = useState(false);
  const manuallyEdited = useRef(false);
  const choosePin = (point: { lat: number; lng: number }) => { manuallyEdited.current = false; setLabel(""); setCity(""); setPin(point); };

  useEffect(() => {
    if (!open) return;
    setMode(locations.length > 0 ? "list" : "add");
    setPreset("المنزل");
    setCustomName("");
    setPhone(defaultPhone);
    setPin(null);
    setLabel("");
    setCity("");
    setRawInput("");
    setLocating(false);
    setResolving(false);
  }, [open, defaultPhone, locations.length]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open || !pin) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void (async () => {
        setResolving(true);
        const result = await reverseGeocode(pin.lat, pin.lng, controller.signal);
        if (controller.signal.aborted) return;
        setResolving(false);
        if (!manuallyEdited.current) { if (result.label) setLabel(result.label); if (result.city) setCity(result.city); }
      })();
    }, 450);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [open, pin?.lat, pin?.lng]);

  const applyPastedLink = (event: FormEvent) => {
    event.preventDefault();
    const parsed = parseLocationInput(rawInput);
    if (!parsed) {
      toast.error("تعذر قراءة الموقع. الصق رابطًا يحتوي على الإحداثيات أو أرقام خطوط العرض والطول؛ الروابط المختصرة لا تعمل هنا.");
      return;
    }
    choosePin(parsed);
    setRawInput("");
  };

  const openInGoogleMaps = () => {
    const url = pin ? buildGoogleMapsLink(pin.lat, pin.lng) : "https://www.google.com/maps";
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const useMyLocation = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      toast.error("متصفحك لا يدعم تحديد الموقع، الصق رابط الموقع من جوجل ماب");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        choosePin({ lat: position.coords.latitude, lng: position.coords.longitude });
      },
      (error) => {
        setLocating(false);
        toast.error(error.code === 1 ? "اسمح للمتصفح بالوصول للموقع، أو حدده على الخريطة." : "تعذر تحديد موقعك. حدد النقطة على الخريطة أو الصق الإحداثيات.");
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  };

  const handleSave = () => {
    const finalName = preset === "موقع آخر" ? customName.trim() : preset;
    if (!finalName) {
      toast.error("أدخل اسمًا للموقع (مثل: المنزل أو العمل)");
      return;
    }
    if (!isValidPhone(phone)) {
      toast.error("يجب أن يبدأ رقم الهاتف بـ 7 ويتكوّن من 9 أرقام.");
      return;
    }
    if (!pin) {
      toast.error("حدد موقع التوصيل أولًا");
      return;
    }
    onAdd({
      name: finalName,
      lat: pin.lat,
      lng: pin.lng,
      address: label.trim() || `${pin.lat.toFixed(5)}، ${pin.lng.toFixed(5)}`,
      city: city.trim(),
      phone: normalizePhone(phone),
    });
  };

  if (!open) return null;

  return (
    <div className="sheet-backdrop fixed inset-0 z-50 flex items-end justify-center bg-foreground/40 backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="location-picker-title"
        className="sheet-panel max-h-[94vh] w-full max-w-[430px] overflow-y-auto rounded-t-[28px] bg-surface px-4 pt-3 pb-5 shadow-2xl"
      >
        <div className="mx-auto h-1.5 w-16 rounded-full bg-muted" />
        <div className="mt-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {mode === "add" && locations.length > 0 ? (
              <Button
                variant="store"
                size="store"
                type="button"
                aria-label="العودة إلى المواقع المحفوظة"
                onClick={() => setMode("list")}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-subtle text-primary"
              >
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : null}
            <h2 id="location-picker-title" className="text-xl font-black text-primary">
              {mode === "list" ? "عناوين التوصيل المحفوظة" : "إضافة موقع توصيل"}
            </h2>
          </div>
          <Button
            variant="store"
            size="store"
            type="button"
            aria-label="إغلاق الخريطة"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-subtle text-muted-foreground"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        {mode === "list" ? (
          <div className="mt-4 space-y-2.5">
            {locations.map((loc) => {
              const active = loc.id === selectedId;
              return (
                <div
                  key={loc.id}
                  className={`flex items-center gap-2 rounded-2xl border p-3 transition-colors ${
                    active
                      ? "border-primary bg-primary-soft/60"
                      : "border-border bg-surface-subtle/60"
                  }`}
                >
                  <Button
                    variant="store"
                    size="store"
                    type="button"
                    onClick={() => {
                      onSelect(loc.id);
                      onClose();
                    }}
                    className="flex min-w-0 flex-1 items-start gap-2.5 text-right"
                  >
                    <span
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${active ? "bg-primary text-primary-foreground" : "bg-surface text-primary"}`}
                    >
                      <LocationIcon name={loc.name} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5 text-sm font-black text-foreground">
                        {loc.name}
                        {active ? <Check className="h-4 w-4 text-primary" /> : null}
                      </span>
                      <span className="mt-0.5 block truncate text-[11px] font-medium text-muted-foreground">
                        {loc.address}
                      </span>
                      {loc.phone ? (
                        <span className="mt-0.5 flex items-center gap-1 text-[11px] font-bold text-primary">
                          <Phone className="h-3 w-3" />
                          <span className="font-latin" dir="ltr">
                            {loc.phone}
                          </span>
                        </span>
                      ) : null}
                    </span>
                  </Button>
                  <Button
                    variant="store"
                    size="store"
                    type="button"
                    aria-label={`حذف موقع ${loc.name}`}
                    onClick={() => onDelete(loc.id)}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-danger-soft hover:text-danger-foreground"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              );
            })}

            <Button
              type="button"
              onClick={() => setMode("add")}
              className="cart-checkout-surface mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl text-sm font-black text-primary-foreground"
            >
              <Plus className="h-4 w-4" />
              إضافة موقع جديد
            </Button>
          </div>
        ) : (
          <>
            <div className="mt-3">
              <p className="mb-1.5 text-xs font-black text-foreground">نوع الموقع</p>
              <div className="grid grid-cols-3 gap-2">
                {LOCATION_PRESETS.map((item) => {
                  const active = preset === item;
                  return (
                    <Button
                      key={item}
                      variant="store"
                      size="store"
                      type="button"
                      onClick={() => setPreset(item)}
                      className={`flex h-10 items-center justify-center gap-1.5 rounded-xl border text-xs font-black transition-colors ${
                        active
                          ? "border-primary bg-primary-soft text-primary"
                          : "border-border bg-surface-subtle text-foreground"
                      }`}
                    >
                      <LocationIcon name={item} />
                      {item}
                    </Button>
                  );
                })}
              </div>
              {preset === "موقع آخر" ? (
                <input
                  value={customName}
                  onChange={(event) => setCustomName(event.target.value)}
                  placeholder="اسم الموقع (مثل: المحل، المزرعة)"
                  aria-label="اسم الموقع"
                  className="mt-2 h-11 w-full rounded-xl border border-border bg-surface-subtle px-3 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                />
              ) : null}
            </div>

            <div className="mt-3">
              <label
                htmlFor="location-phone-input"
                className="mb-1.5 block text-xs font-black text-foreground"
              >
                رقم الهاتف لهذا الموقع
              </label>
              <input
                id="location-phone-input"
                type="tel"
                dir="ltr"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="7XXXXXXXX"
                className="font-latin h-11 w-full rounded-xl border border-border bg-surface-subtle px-3 text-left text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
              />
            {phone && !isValidPhone(phone) ? <p role="alert" className="mt-1 text-xs text-red-600">يجب أن يبدأ رقم الهاتف بـ 7 ويتكوّن من 9 أرقام.</p> : null}
            </div>

            <p className="mt-3 text-xs font-bold text-foreground">اضغط على الخريطة لتحديد عنوان التوصيل</p>
            <div className="mt-1.5 h-[34vh] min-h-[190px] overflow-hidden rounded-2xl border border-border bg-surface-subtle">
              <DeliveryMap pin={pin} onPick={choosePin} />
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground">يمكنك تكبير الخريطة أو استخدام موقعك الحالي. الخريطة من OpenStreetMap.</p>
            <Button
              type="button"
              onClick={openInGoogleMaps}
              className="cart-checkout-surface mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-black text-primary-foreground"
            >
              <ExternalLink className="h-4 w-4" />
              فتح الموقع في خرائط Google
            </Button>

            <form className="mt-2 flex gap-2" onSubmit={applyPastedLink}>
              <input
                value={rawInput}
                onChange={(event) => setRawInput(event.target.value)}
                placeholder="رابط بالإحداثيات أو 14.54, 49.12"
                aria-label="رابط الموقع من جوجل ماب"
                dir="ltr"
                className="h-11 min-w-0 flex-1 rounded-xl border border-border bg-surface-subtle px-3 text-left text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
              />
              <Button
                type="submit"
                className="h-11 rounded-xl border border-border bg-surface px-4 text-xs font-black text-primary hover:bg-surface-subtle"
              >
                تحديد
              </Button>
            </form>

            <div className="mt-2.5 flex items-start gap-2 rounded-xl bg-primary-soft/60 p-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <div className="min-w-0 flex-1">
                <p className="text-[11px] leading-snug font-black text-foreground">
                  {label || "لم يتم تحديد الموقع بعد"}
                </p>
                <p className="mt-0.5 text-[10px] font-medium text-muted-foreground">
                  {resolving
                    ? "جارٍ قراءة العنوان…"
                    : pin
                      ? `${pin.lat.toFixed(5)}، ${pin.lng.toFixed(5)}`
                      : "حدّد الموقع ليظهر العنوان هنا"}
                </p>
              </div>
            </div>

            <Button
              variant="store"
              size="store"
              type="button"
              onClick={useMyLocation}
              className="mt-2.5 flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-border bg-surface text-xs font-black text-primary hover:bg-surface-subtle"
            >
              {locating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Crosshair className="h-4 w-4" />
              )}
              استخدام موقعي الحالي
            </Button>

            {pin ? <div className="mt-3 space-y-2">
              <label className="block text-xs font-bold">العنوان التفصيلي <input value={label} onChange={(event) => { manuallyEdited.current = true; setLabel(event.target.value); }} placeholder="الشارع، الحي، علامة مميزة" className="mt-1 h-11 w-full rounded-xl border border-border bg-surface-subtle px-3 text-sm" /></label>
              <label className="block text-xs font-bold">المدينة <input value={city} onChange={(event) => { manuallyEdited.current = true; setCity(event.target.value); }} placeholder="اسم المدينة" className="mt-1 h-11 w-full rounded-xl border border-border bg-surface-subtle px-3 text-sm" /></label>
            </div> : null}
            <Button
              type="button"
              onClick={handleSave}
              disabled={busy || !pin}
              className="cart-checkout-surface mt-2.5 flex h-12 w-full items-center justify-center gap-2 rounded-xl text-base font-black text-primary-foreground disabled:opacity-60"
            >
              حفظ الموقع
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
