'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BrandLogo } from './brand-logo';

const navigation = [['Home', '/'], ['Services', '/solar-packages'], ['Find Your Solar Package', '/solar-calculator'], ['About', '/about'], ['Contact', '/contact']];

export function Header() {
  const pathname = usePathname();
  const current = (url: string) => (pathname === url || pathname.startsWith(url + '/') ? 'page' : undefined);
  const links = navigation.map(([label, url]) => <Link key={url} href={url} aria-current={current(url)}>{label}</Link>);
  return <>
    <div className="topbar"><div className="wrap"><span>Power today. Confidence for tomorrow.</span><span className="right">DESIGN · SUPPLY · INSTALL · SUPPORT</span></div></div>
    <header className="site-header">
      <div className="wrap nav">
        <Link href="/" className="brand" aria-label="3Es Solar Energy Solutions and Services home"><BrandLogo/></Link>
        <nav className="links" aria-label="Main navigation">{links}<Link className="btn" href="/request-quotation">Request a quote</Link></nav>
        {/* Keyed by route so the menu closes after client-side navigation. */}
        <details className="mobile-menu" key={pathname}>
          <summary>Menu <span aria-hidden="true">☰</span></summary>
          <nav aria-label="Mobile navigation">{links}<Link className="btn" href="/request-quotation">Request a quote</Link></nav>
        </details>
      </div>
    </header>
  </>;
}
