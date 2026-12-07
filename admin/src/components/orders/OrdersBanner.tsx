import { ShoppingCart } from "lucide-react";
import ordersBanner from "@/assets/suntree-breakers.webp";

export function OrdersBanner() {
  return (
    <section className="suntree-banner-bg relative overflow-hidden rounded-[18px] text-primary-foreground shadow-sm">
      <div className="pointer-events-none absolute inset-y-0 left-0 w-[42%] sm:w-[33%]">
        <img
          src={ordersBanner}
          alt="قواطع سنتري الكهربائية"
          className="suntree-breakers-mask h-full w-full object-cover object-center"
        />
      </div>

      <div className="relative z-10 flex min-h-[124px] flex-col justify-center gap-1 p-3.5 pr-4 sm:min-h-[148px] sm:p-5">
        <h1 className="flex items-center gap-2 text-[19px] font-extrabold leading-snug tracking-tight sm:text-[26px]">
          <ShoppingCart className="h-5 w-5 shrink-0 sm:h-6.5 sm:w-6.5" strokeWidth={2} />
          <span>الطلبات</span>
        </h1>
        <p className="text-[12.5px] font-medium opacity-90 sm:text-[15px]">
          إدارة ومتابعة جميع طلبات العملاء
        </p>
      </div>
    </section>
  );
}
