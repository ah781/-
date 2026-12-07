import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { ArrowRight, Landmark, Minus, Pencil, Plus, Save, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import type { Session } from '@supabase/supabase-js';
import { Button } from '@/components/ui/button';
import { AdminPage, pageMeta } from '@/components/products/AdminPage';
import { ContentField, ContentImage, ContentToggle } from '@/components/store/EditorControls';
import { supabase } from '@/integrations/mariadb/client';

export const Route = createFileRoute('/banks')({ head: () => pageMeta('إدارة البنوك والحسابات', 'إضافة وتعديل البنوك وحسابات استقبال المدفوعات في متجر سنتري.'), component: BanksPage });

const PRESET_BANKS = [
  { name: 'بنك اليمن للبناء والتعمير', short: 'YCB' },
  { name: 'كاك بنك', short: 'CAC' },
  { name: 'بنك سبأ', short: 'SABA' },
  { name: 'بنك الكريمي', short: 'KURAIMI' },
  { name: 'بنك اليمن الدولي', short: 'YIB' },
];
const CURRENCIES = [{ v: 'YER', l: 'ريال يمني (YER)' }, { v: 'SAR', l: 'ريال سعودي (SAR)' }, { v: 'USD', l: 'دولار أمريكي (USD)' }];
type Bank = { id: string; bank_name: string; account_name: string; account_number: string; account_type: string; currency: string; beneficiary: string; visible: boolean; sort_order: number; logo: string; iban: string };
const empty = (): Bank => ({ id: '', bank_name: '', account_name: '', account_number: '', account_type: 'حساب جاري', currency: 'YER', beneficiary: '', visible: true, sort_order: 1, logo: '', iban: '' });

function BanksPage() {
  const navigate = useNavigate();
  const [session, setSession] = useState<Session | null>(null);
  const [rows, setRows] = useState<Bank[]>([]);
  const [loadState, setLoadState] = useState<'loading' | 'loaded' | 'error'>('loading');
  const [bank, setBank] = useState<Bank>(empty);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [custom, setCustom] = useState(false);
  const update = <K extends keyof Bank>(k: K, v: Bank[K]) => setBank(b => ({ ...b, [k]: v }));

  const load = async () => {
    setLoadState('loading');
    const { data, error: e } = await supabase.from('bank_accounts').select('*').order('sort_order');
    if (e) { setLoadState('error'); toast.error('تعذر تحميل البنوك'); } else { setRows(data as Bank[]); setLoadState('loaded'); }
  };
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    void load();
    return () => data.subscription.unsubscribe();
  }, []);

  const save = async () => {
    if (!session) { setError('سجّل الدخول أولاً لحفظ البنك'); return; }
    setSaving(true);
    const { id, ...fields } = bank;
    const res = id ? await supabase.from('bank_accounts').update(fields).eq('id', id).select('id') : await supabase.from('bank_accounts').insert(fields).select('id');
    setSaving(false);
    if (res.error || !res.data?.length) { setError('لم يتم حفظ البنك. تحقق من الصلاحيات والاتصال.'); return; }
    toast.success(id ? 'تم تحديث البنك' : 'تم حفظ البنك'); setBank(empty()); setCustom(false); setError(''); void load();
  };
  const remove = async (row: Bank) => {
    if (!window.confirm(`حذف ${row.bank_name}؟`)) return;
    const { data, error: e } = await supabase.from('bank_accounts').delete().eq('id', row.id).select('id');
    if (e || !data?.length) toast.error('لم يتم الحذف. تحقق من الصلاحيات والاتصال.'); else { toast.success('تم الحذف'); if (bank.id === row.id) setBank(empty()); void load(); }
  };
  const isPreset = PRESET_BANKS.some(p => p.name === bank.bank_name);

  return <AdminPage active="more">
    <header className="content-heading"><Button variant="ghost" size="icon" aria-label="العودة" onClick={() => void navigate({ to: '/more' })}><ArrowRight /></Button><div><h1>إدارة البنوك والحسابات</h1><p>حسابات استقبال المدفوعات في المتجر</p></div></header>

    <form className="content-form" onSubmit={e => { e.preventDefault(); void save(); }}>
      <section className="content-section">
        <h2 className="mb-3 flex items-center gap-2 text-lg font-extrabold"><Landmark className="text-primary" />{bank.id ? 'تعديل البنك' : 'إضافة بنك جديد'}</h2>
        <div className="editor-fields">
          <ContentField label="اسم البنك" required>{custom || (bank.bank_name && !isPreset)
            ? <input required placeholder="اكتب اسم البنك" value={bank.bank_name} onChange={e => update('bank_name', e.target.value)} />
            : <select required value={bank.bank_name} onChange={e => { if (e.target.value === '__other') { setCustom(true); update('bank_name', ''); } else update('bank_name', e.target.value); }}><option value="">اختر البنك</option>{PRESET_BANKS.map(p => <option key={p.short}>{p.name}</option>)}<option value="__other">أخرى</option></select>}</ContentField>
          <ContentField label="اسم الحساب" required><input required placeholder="مثال: متجر سنتري للكهربائيات" value={bank.account_name} onChange={e => update('account_name', e.target.value)} /></ContentField>
          <ContentField label="رقم الحساب / الآيبان" required><input required dir="ltr" placeholder="أدخل رقم الحساب أو IBAN" value={bank.account_number} onChange={e => update('account_number', e.target.value)} /></ContentField>
          <ContentField label="نوع الحساب" required><select value={bank.account_type} onChange={e => update('account_type', e.target.value)}><option>حساب جاري</option><option>حساب توفير</option><option>محفظة إلكترونية</option></select></ContentField>
          <ContentField label="اسم صاحب الحساب" required><input required placeholder="مثال: أحمد محمد الصافي" value={bank.beneficiary} onChange={e => update('beneficiary', e.target.value)} /></ContentField>
          <ContentField label="العملة" required><select value={bank.currency} onChange={e => update('currency', e.target.value)}>{CURRENCIES.map(c => <option key={c.v} value={c.v}>{c.l}</option>)}</select></ContentField>
          <div><ContentToggle label={`حالة الحساب: ${bank.visible ? 'مفعل' : 'متوقف'}`} checked={bank.visible} onChange={v => update('visible', v)} />
            <ContentField label="ترتيب العرض"><div className="flex items-center gap-2"><Button type="button" variant="outline" size="icon" aria-label="إنقاص" onClick={() => update('sort_order', Math.max(1, bank.sort_order - 1))}><Minus /></Button><span className="flex-1 text-center font-bold">{bank.sort_order}</span><Button type="button" variant="outline" size="icon" aria-label="زيادة" onClick={() => update('sort_order', bank.sort_order + 1)}><Plus /></Button></div></ContentField></div>
          <div><span className="mb-1 block text-sm font-bold">شعار البنك (اختياري)</span><ContentImage label="رفع شعار البنك" hint="512 × 512" image={bank.logo} onChange={v => update('logo', v)} onError={setError} /></div>
        </div>
        <h3 className="mt-4 mb-2 font-extrabold">اختر البنك</h3>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {PRESET_BANKS.map(p => <Button key={p.short} type="button" variant={bank.bank_name === p.name ? 'default' : 'outline'} className="h-auto flex-col py-3 text-xs whitespace-normal" onClick={() => { setCustom(false); update('bank_name', p.name); }}><strong>{p.short}</strong><span>{p.name}</span></Button>)}
          <Button type="button" variant="outline" className="h-auto flex-col py-3 text-xs" onClick={() => { setCustom(true); update('bank_name', ''); }}><Plus />أخرى</Button>
        </div>
      </section>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="content-save"><Button type="submit" disabled={saving}><Save />{bank.id ? 'حفظ التعديلات' : 'حفظ البنك'}</Button><Button type="button" variant="outline" className="text-destructive border-destructive" onClick={() => { setBank(empty()); setCustom(false); setError(''); }}><X />إلغاء</Button></div>
    </form>
    <section className="content-saved"><h2>البنوك المحفوظة</h2>
      {loadState === 'loading' && <p role="status">جارٍ تحميل البنوك…</p>}
      {loadState === 'error' && <div role="alert">تعذر تحميل البنوك. <button type="button" className="underline" onClick={() => void load()}>إعادة المحاولة</button></div>}
      {loadState === 'loaded' && rows.length === 0 && <p className="text-sm text-muted-foreground">لا توجد بنوك بعد.</p>}
      {rows.map(row => <article className="content-row" key={row.id}>{row.logo ? <img src={row.logo} alt={row.bank_name} /> : <Landmark className="size-10 text-primary" />}<div><strong>{row.bank_name}</strong><p dir="auto">{row.account_name || row.beneficiary} · {row.account_number} · {row.currency} · {row.visible ? 'مفعل' : 'متوقف'}</p></div><Button variant="ghost" size="icon" aria-label={`تعديل ${row.bank_name}`} onClick={() => { setBank({ ...empty(), ...row }); setCustom(!PRESET_BANKS.some(p => p.name === row.bank_name)); window.scrollTo({ top: 0, behavior: 'smooth' }); }}><Pencil /></Button><Button variant="ghost" size="icon" aria-label={`حذف ${row.bank_name}`} onClick={() => void remove(row)}><Trash2 /></Button></article>)}
    </section>
  </AdminPage>;
}

