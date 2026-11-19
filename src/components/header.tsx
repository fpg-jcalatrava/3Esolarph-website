'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const navigation = [['About', '/about'], ['Services', '/services'], ['Solar packages', '/solar-packages'], ['Estimator', '/solar-calculator'], ['Projects', '/projects'], ['Contact', '/contact']];

export function Header() {
  const pathname = usePathname();
  const current = (url: string) => (pathname === url || pathname.startsWith(url + '/') ? 'page' : undefined);
  const links = navigation.map(([label, url]) => <Link key={url} href={url} aria-current={current(url)}>{label}</Link>);
  return <>
    <div className="topbar"><div className="wrap"><span>Solar and energy storage solutions for the Philippines</span><span className="right">DESIGN · SUPPLY · INSTALL · SUPPORT</span></div></div>
    <header className="site-header">
      <div className="wrap nav">
        <Link href="/" className="brand" aria-label="3Es Solar home"><span className="brand-mark">3E<span>s</span></span><span><b>SOLAR</b><small>Solutions &amp; Services</small></span></Link>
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
