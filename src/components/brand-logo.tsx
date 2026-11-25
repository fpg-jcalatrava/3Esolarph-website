import Image from 'next/image';

/** Display the logo on a transparent background. */
export function BrandLogo() {
  return <span className="brand-logo"><Image src="/3es-brand-logo-transparent.png" alt="3Es Solar Energy Solutions and Services" width={2172} height={724} className="brand-logo-image" priority /></span>;
}
