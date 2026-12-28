import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, Mail, MessageCircle, ClipboardList } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Contact Us',
  description: 'Get in touch with 3Es Solar Energy Solutions and Services by Messenger, Viber, email, or our quotation form.',
};

export default function ContactPage() {
  return <>
    <section className="contact-hero"><div className="wrap"><span className="contact-kicker">CONTACT 3ES SOLAR</span><h1>Let’s start a conversation<span>.</span></h1><p>Have questions about solar, our packages, or your property? Get in touch—we’re here to help you explore the right next step.</p></div></section>
    <section className="contact-content"><div className="wrap contact-layout"><div className="contact-main"><span className="eyebrow">WE’RE HERE TO HELP</span><h2>Choose how you’d like to reach us.</h2><p className="contact-intro">Whether you’re ready to request a quotation or simply have a question, connect with our team in the way that works for you.</p>
      <div className="contact-options"><article className="contact-option"><span className="contact-icon"><MessageCircle size={22}/></span><div><h3>Chat with us on Viber</h3><p>Start a conversation with our business account.</p><a className="contact-link" href="https://viber.me/639272061608" target="_blank" rel="noopener noreferrer">Open Viber <ArrowUpRight size={16}/><span className="sr-only"> (opens in a new tab)</span></a></div></article>
      <article className="contact-option"><span className="contact-icon"><MessageCircle size={22}/></span><div><h3>Message us on Facebook</h3><p>Chat with the 3Es Solar team on Messenger.</p><a className="contact-link" href="https://m.me/61597774800681" target="_blank" rel="noopener noreferrer">Open Messenger <ArrowUpRight size={16}/><span className="sr-only"> (opens in a new tab)</span></a></div></article>
      <article className="contact-option"><span className="contact-icon"><Mail size={22}/></span><div><h3>Send us an email</h3><p>Share your questions or tell us about your solar plans.</p><a className="contact-link contact-email" href="mailto:sales@3esolarph.com">sales@3esolarph.com</a></div></article>
      <article className="contact-option"><span className="contact-icon"><ClipboardList size={22}/></span><div><h3>Request a quotation</h3><p>Tell us about your property and electricity needs.</p><Link className="contact-link" href="/request-quotation">Complete the inquiry form <ArrowUpRight size={16}/></Link></div></article></div>
    </div><aside className="contact-qr-card"><div><span className="eyebrow">CONNECT ON VIBER</span><h2>Scan to chat with us.</h2><p>Open Viber on your phone and scan the code to visit our business account.</p></div><div className="contact-qr-image"><Image src="/3es-viber-qr.png" width={368} height={416} alt="Viber QR code for 3Es Solar Energy Solutions and Services" sizes="(max-width: 800px) 260px, 300px"/></div><a className="btn contact-viber-button" href="https://viber.me/639272061608" target="_blank" rel="noopener noreferrer">Open Viber <ArrowUpRight size={16}/><span className="sr-only"> (opens in a new tab)</span></a></aside></div></section>
  </>;
}
