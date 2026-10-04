import type { Metadata } from 'next';
import './styles.css';
import { StoreHeader,StoreFooter } from '@/components/store';
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
export const metadata:Metadata={
  ...(siteUrl ? { metadataBase: new URL(siteUrl), alternates: { canonical: '/' } } : {}),
  title:'Pickle Fusion | Homemade Non-Veg Pickles',
  description:'Pickle Fusion — Where Spice Meets Bite. Explore homemade non-veg and Gongura pickles.',
  openGraph:{type:'website',siteName:'Pickle Fusion',title:'Pickle Fusion | Homemade Non-Veg Pickles',description:'Pickle Fusion — Where Spice Meets Bite. Explore homemade non-veg and Gongura pickles.'},
  twitter:{card:'summary',title:'Pickle Fusion | Homemade Non-Veg Pickles',description:'Pickle Fusion — Where Spice Meets Bite.'},
};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body><StoreHeader/>{children}<StoreFooter/></body></html>}
