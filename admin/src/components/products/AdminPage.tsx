import { useNavigate } from '@tanstack/react-router';
import { Box, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { BottomNav } from '@/components/dashboard/BottomNav';
import type { NavTabKey } from '@/data/dashboard-data';
export const NAV_PATHS = {home:'/',products:'/products',orders:'/orders',reports:'/reports',more:'/more'} as const;
export function AdminPage({children,active='products',hideNav=false}:{children:ReactNode;active?:NavTabKey;hideNav?:boolean}) {
 const navigate=useNavigate();
 return <div className="admin-page"><DashboardHeader onOpenMenu={()=>void navigate({to:'/more'})} onPreviewStore={()=>window.location.assign('/')} /><main className="admin-main pb-28">{children}</main>{!hideNav&&<BottomNav activeTab={active} onTabChange={tab=>void navigate({to:NAV_PATHS[tab]})}/>}</div>;
}
export function PageBanner({title,subtitle,image,icon:Icon=Box}:{title:string;subtitle:string;image:string;icon?:LucideIcon}) {
 return <section className="page-banner suntree-header-bg"><img src={image} alt=""/><div><h1><Icon/>{title}</h1><p>{subtitle}</p></div></section>;
}
export function pageMeta(title:string,description:string){return {meta:[{title:`${title} | سنتري SUNTREE`},{name:'description',content:description},{property:'og:title',content:`${title} | سنتري SUNTREE`},{property:'og:description',content:description},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]};}
