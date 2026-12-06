'use client';
import {usePathname} from 'next/navigation';
import Header from './Header';
import Footer from './Footer';
import MobileBar from './MobileBar';
import WhatsAppFloat from './WhatsAppFloat';
export function Top(){return usePathname().startsWith('/admin/')?null:<Header/>}
export function Bottom(){return usePathname().startsWith('/admin/')?null:<><Footer/><WhatsAppFloat/><MobileBar/></>}
