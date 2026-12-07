# لوحة إدارة سنتري

لوحة إدارة عربية لمتجر المعدات الكهربائية، مبنية بـ TanStack Start وReact وSupabase.

## التشغيل

اضبط VITE_SUPABASE_URL وVITE_SUPABASE_PUBLISHABLE_KEY في .env.local وفق .env.example. ثبّت الاعتماديات باستخدام bun install --frozen-lockfile، ثم شغّل bun run dev. للبناء استخدم bun run build، وللاختبارات bun run test. لا تضع مفتاح service_role في إعدادات الواجهة.

## أجزاء المشروع

| المسار | الوظيفة |
|---|---|
| src/components/AdminAccess.tsx | الدخول والتحقق من دور الحساب وصلاحيات الصفحات |
| src/features/dashboard | قراءة مبيعات الفترة والتقارير وتصدير CSV |
| src/features/orders | عرض الطلبات والسندات وتحديث حالاتها |
| src/features/inventory | قراءة الرصيد وتسجيل حركات الأصناف |
| src/components/products وsrc/components/store | ربط المنتجات والأقسام والبنرات المحفوظة بالواجهات |
| src/routes | صفحات الإدارة والتوجيه |
| deployment/sql | تحديثات القاعدة، وتهيئة المالك، وفحوصات ما بعد التحديث |
| tests/database | قاعدة اختبار مؤقتة وفحص دورة الطلب والسند وتزامن الشراء |

راجع deployment/README_AR.md قبل تطبيق تحديثات قاعدة البيانات على مشروع Supabase، وDEVELOPMENT_STATUS_AR.md لتفاصيل النطاق والتحقق.
