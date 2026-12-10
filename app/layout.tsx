import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'OrtBlick · Dein persönliches Lagebild', description: 'Alle wichtigen Informationen für Zuhause, Arbeit und unterwegs. Dein privates Standort-Dashboard.', applicationName:'OrtBlick',manifest:'/manifest.webmanifest',icons:{icon:'/favicon.svg',apple:'/icon.svg'}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="de"><body>{children}</body></html>;}
