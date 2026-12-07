export const CATEGORIES = ['القواطع', 'الأسلاك', 'الصناديق', 'الإكسسوارات'] as const;
export type Category = typeof CATEGORIES[number];
export interface Product {
 id: string; name: string; sku: string; category: string; cost?: number; subcategory: string; brand: string; model: string;
 price: number; originalPrice: number; stock: number; minStock: number; trackInventory: boolean; active: boolean;
 images: string[]; description: string; specs: Array<{name: string; value: string}>;
 warranty: string; warrantyDetails: string; featured: boolean; isNew: boolean; special: boolean; seoTitle: string; seoDescription: string;
}
export function blankProduct(): Product {
 return { id: '', name: '', sku: '', category: '', subcategory: '', brand: 'SUNTREE', model: '', price: 0, originalPrice: 0, stock: 0, minStock: 5, trackInventory: true, active: true, images: [], description: '', specs: [], warranty: '', warrantyDetails: '', featured: false, isNew: false, special: false, seoTitle: '', seoDescription: '' };
}
export const INITIAL_PRODUCTS: Product[] = [];
export function productStatus(p: Product): 'available'|'low'|'inactive' { return !p.active ? 'inactive' : p.trackInventory && p.stock <= p.minStock ? 'low' : 'available'; }
export function filterProducts(products: Product[], query: string, category: string, status: string) {
 const text=query.trim().toLocaleLowerCase();
 return products.filter(p => (!text || `${p.name} ${p.sku}`.toLocaleLowerCase().includes(text)) && (category==='all'||p.category===category) && (status==='all'||productStatus(p)===status));
}
export const MAX_PRODUCT_IMAGES = 5;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export function imageUploadError(files: Array<{type:string;size:number}>, existing: number): string | null {
 if(files.length+existing>MAX_PRODUCT_IMAGES) return 'الحد الأقصى 5 صور للمنتج';
 if(files.some(f=>!['image/jpeg','image/png','image/webp'].includes(f.type))) return 'يرجى اختيار صور JPG أو PNG أو WebP';
 if(files.some(f=>f.size>MAX_IMAGE_BYTES)) return 'الحد الأقصى لحجم الصورة 5MB';
 return null;
}
