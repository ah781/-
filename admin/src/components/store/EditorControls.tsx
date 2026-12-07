import { useRef, useState, type ReactNode } from 'react';
import { UploadCloud, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { imageUploadError } from '@/data/products-data';
import { ImageEditor } from './ImageEditor';
export function ContentField({ label, required = false, children }: { label: string; required?: boolean; children: ReactNode }) {
  return <label className="editor-field"><span>{label} {required && <em>*</em>}</span>{children}</label>;
}
export function ContentToggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return <label className="display-option"><span>{label}</span><Switch checked={checked} onCheckedChange={onChange} /></label>;
}
export function ContentImage({ image, onChange, label, hint, onError, aspect = 1 }: { image: string; onChange: (image: string) => void; label: string; hint: string; onError: (message: string) => void; aspect?: number }) {
  const ref = useRef<HTMLInputElement>(null);
  const [editing, setEditing] = useState(false);
  const upload = (file: File | undefined) => {
    if (!file) return;
    const error = imageUploadError([file], 0);
    if (error) { onError(error); return; }
    const reader = new FileReader();
    reader.onload = () => { if (typeof reader.result === 'string') { onChange(reader.result); onError(''); } };
    reader.onerror = () => onError('تعذر قراءة الصورة');
    reader.readAsDataURL(file);
  };
  return <div className="content-image"><input ref={ref} hidden type="file" accept="image/jpeg,image/png,image/webp" aria-label={label} onChange={e => { upload(e.target.files?.[0]); e.target.value = ''; }} /><Button type="button" variant="ghost" className="image-upload" onClick={() => ref.current?.click()} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); upload(e.dataTransfer.files[0]); }}><UploadCloud /><strong>{label}</strong><span>JPG، PNG، WebP</span><span>{hint}</span></Button>{image && <div className="content-image-preview"><button type="button" aria-label="تحرير الصورة" onClick={() => setEditing(true)}><img src={image} alt={label} /></button><Button type="button" variant="destructive" size="icon" aria-label="إزالة الصورة" onClick={() => onChange('')}><X /></Button></div>}<ImageEditor src={image} open={editing} onClose={() => setEditing(false)} onSave={onChange} aspect={aspect}/></div>;
}
