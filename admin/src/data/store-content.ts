export interface StoreCategory {
  id: string; name: string; englishName: string; parentId: string; order: number;
  image: string; banner: string; cardColor: string; showOnHome: boolean; imageScale: number; homeImageScale: number; imageX: number; imageY: number; productCount: number; icon: string; visible: boolean; featured: boolean; description: string;
}
export interface StoreBanner {
  id: string; title: string; subtitle: string; buttonText: string; link: string;
  position: string; size: string; order: number; active: boolean; home: boolean;
  start: string; end: string; image: string; style: string;
}
export function newCategory(): StoreCategory {
  return { id: '', name: '', englishName: '', parentId: '', order: 1, image: '', banner: '', cardColor: '#E8F8EC', showOnHome: true, imageScale: .8, homeImageScale: .8, imageX: 50, imageY: 50, productCount: 0, icon: 'layers', visible: true, featured: false, description: '' };
}
export function newBanner(): StoreBanner {
  return { id: '', title: '', subtitle: '', buttonText: '', link: '', position: 'الرئيسية', size: 'كبير', order: 1, active: true, home: true, start: '', end: '', image: '', style: 'default' };
}
