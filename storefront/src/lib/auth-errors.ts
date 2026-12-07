export function getAuthErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  const normalized = message.toLowerCase();

  if (normalized.includes("invalid login credentials")) {
    return "البريد الإلكتروني أو كلمة المرور غير صحيحة.";
  }
  if (normalized.includes("email not confirmed")) {
    return "تحقق من بريدك الإلكتروني واضغط رابط التأكيد أولاً.";
  }
  if (normalized.includes("user already registered")) {
    return "يوجد حساب مسجل بهذا البريد الإلكتروني بالفعل.";
  }
  if (normalized.includes("password") && normalized.includes("at least")) {
    return "اختر كلمة مرور أطول وأقوى.";
  }
  if (normalized.includes("current password")) {
    return "كلمة المرور الحالية غير صحيحة أو مطلوبة.";
  }
  if (normalized.includes("rate limit")) {
    return "تمت محاولات كثيرة. انتظر قليلاً ثم حاول مجدداً.";
  }

  return message || "تعذر إكمال العملية. حاول مرة أخرى.";
}
