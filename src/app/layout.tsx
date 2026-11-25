import type {Metadata, Viewport} from 'next'; import './globals.css'; import {Header} from '@/components/header'; import {Footer} from '@/components/layout';
export const metadata:Metadata={metadataBase:new URL('https://3esolarph.com'),title:{default:'3Es Solar Energy Solutions and Services',template:'%s | 3Es Solar'},description:'Thoughtful solar installations, hybrid systems and energy storage solutions in the Philippines.'};
export const viewport:Viewport={themeColor:'#05603a'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body><Header/><main>{children}</main><Footer/></body></html>}
