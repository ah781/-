import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { imageUploadError } from "@/data/products-data";

type Props = { src: string; open: boolean; onClose: () => void; onSave: (value: string) => void; aspect?: number };
export function ImageEditor({ src, open, onClose, onSave, aspect = 1 }: Props) {
  const [image, setImage] = useState(src);
  const [scale, setScale] = useState(0.8);
  const [x, setX] = useState(50);
  const [y, setY] = useState(50);
  const [background, setBackground] = useState("transparent");
  const [error, setError] = useState("");
  const pointers = useRef(new Map<number, {x:number;y:number}>());
  const lastDistance = useRef<number | null>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { if (open) { setImage(src); setScale(.8); setX(50); setY(50); setBackground("transparent"); setError(""); } }, [open, src]);
  function choose(file?: File) {
    if (!file) return;
    const message = imageUploadError([file], 0);
    if (message) { setError(message); return; }
    const reader = new FileReader();
    reader.onload = () => { if (typeof reader.result === "string") { setImage(reader.result); setError(""); } };
    reader.onerror = () => setError("تعذر قراءة الصورة");
    reader.readAsDataURL(file);
  }
  function down(event: PointerEvent<HTMLDivElement>) {
    try { event.currentTarget.setPointerCapture(event.pointerId); } catch {}
    pointers.current.set(event.pointerId, {x:event.clientX,y:event.clientY});
  }
  function move(event: PointerEvent<HTMLDivElement>) {
    const previous = pointers.current.get(event.pointerId);
    if (!previous) return;
    pointers.current.set(event.pointerId, {x:event.clientX,y:event.clientY});
    const points = [...pointers.current.values()];
    if (points.length >= 2 && points[0] && points[1]) {
      const distance = Math.hypot(points[0].x-points[1].x,points[0].y-points[1].y);
      if (lastDistance.current) setScale(value => Math.max(.2,Math.min(1.5,value * distance / lastDistance.current!)));
      lastDistance.current = distance;
    } else {
      const bounds = event.currentTarget.getBoundingClientRect();
      setX(value => Math.max(0,Math.min(100,value + (event.clientX-previous.x) / bounds.width * 100)));
      setY(value => Math.max(0,Math.min(100,value + (event.clientY-previous.y) / bounds.height * 100)));
    }
  }
  function up(event: PointerEvent<HTMLDivElement>) { pointers.current.delete(event.pointerId); lastDistance.current = null; }
  async function save() {
    if (!image) { onSave(""); onClose(); return; }
    try {
      const source = new Image();
      source.src = image;
      await source.decode();
      const canvas = document.createElement("canvas");
      canvas.width = 1200; canvas.height = Math.round(1200 / aspect);
      const context = canvas.getContext("2d");
      if (!context) throw Error();
      if (background === "white") { context.fillStyle = "#fff"; context.fillRect(0,0,canvas.width,canvas.height); }
      const factor = Math.min(canvas.width*scale/source.naturalWidth,canvas.height*scale/source.naturalHeight);
      const width = source.naturalWidth*factor, height = source.naturalHeight*factor;
      context.drawImage(source,canvas.width*x/100-width/2,canvas.height*y/100-height/2,width,height);
      onSave(canvas.toDataURL("image/webp",.92)); onClose();
    } catch { setError("تعذر تجهيز الصورة. جرّب اختيار الصورة مرة أخرى."); }
  }
  return <Sheet open={open} onOpenChange={(value) => { if (!value) onClose(); }}><SheetContent side="bottom" dir="rtl" className="image-editor-sheet" aria-describedby={undefined}>
    <SheetTitle>تحرير الصورة</SheetTitle>
    <div className="image-editor-preview" style={{aspectRatio:String(aspect), background:background === "white" ? "#fff" : "repeating-conic-gradient(#e4e9e6 0% 25%,#fff 0% 50%) 50% / 18px 18px"}} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      {image && <img src={image} alt="معاينة الصورة" draggable={false} style={{width:`${scale*100}%`,height:`${scale*100}%`,left:`${x}%`,top:`${y}%`}}/>}
    </div>
    <p className="text-xs text-muted-foreground">حرّك الصورة بإصبع، أو كبّرها بإصبعين. المنطقة الظاهرة هي الجزء المحفوظ.</p>
    <label className="editor-field"><span>حجم الصورة {Math.round(scale*100)}٪</span><input type="range" min="20" max="150" value={Math.round(scale*100)} onChange={e => setScale(Number(e.target.value)/100)}/></label>
    <div className="flex flex-wrap gap-2"><button type="button" className="rounded-lg border px-3 py-2" onClick={() => input.current?.click()}>اختيار أو استبدال الصورة</button><button type="button" className="rounded-lg border px-3 py-2" onClick={() => setImage("")}>حذف الصورة</button><button type="button" className="rounded-lg border px-3 py-2" onClick={() => {setX(50);setY(50);setScale(.8);}}>توسيط وإعادة ضبط</button></div>
    <input hidden ref={input} type="file" accept="image/jpeg,image/png,image/webp" onChange={e => { choose(e.target.files?.[0]); e.target.value=""; }}/>
    <label className="editor-field"><span>الخلفية</span><select value={background} onChange={e => setBackground(e.target.value)}><option value="transparent">شفافة</option><option value="white">بيضاء</option></select></label>
    {error && <p role="alert" className="text-destructive">{error}</p>}
    <button type="button" className="min-h-11 rounded-xl bg-primary px-4 font-bold text-primary-foreground" onClick={() => void save()}>حفظ المعاينة</button>
  </SheetContent></Sheet>;
}
