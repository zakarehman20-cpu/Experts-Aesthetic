import React, { useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { buildWhatsAppLink } from '../lib/pakistan';
import { subscribeNewsletter } from '../services/firestoreService';

export function Footer() {
  const { navigate, settings, showToast } = useMarketplace();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) return;
    setSubmitting(true);
    try {
      await subscribeNewsletter(email);
      setEmail('');
      showToast(`Subscribed to ${settings.storeName || 'Experts Aesthetic and Services'} updates.`, 'success');
    } catch {
      showToast('Could not subscribe right now.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="bg-[#0F2342] text-slate-200 border-t border-slate-800 mt-20 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        <div>
          <div className="font-display text-2xl font-bold text-white mb-3">{settings.storeName}</div>
          <p className="text-sm text-slate-300 leading-relaxed mb-4">
            {settings.tagline || 'Cosmetics, Clinical Skincare & Aesthetic Medical Equipment across Pakistan.'}
          </p>
          <p className="text-xs text-slate-400">
            {settings.headquartersAddress || 'Bangalow # B-64, Block 17, F.B Area, Gulberg, Near HBL Bank, Karachi'}
          </p>
          <p className="text-xs text-slate-400 mt-2 space-y-0.5 leading-relaxed">
            <span className="block font-semibold text-slate-200">TO STUDY MORE, PLEASE REACH OUT TO US AT:</span>
            <span className="block">{settings.supportPhone || '+923443023399'} COUNTRYWIDE INQUIRY</span>
            <span className="block">+923332044255 FOR PUNJAB / AJK</span>
            <span className="block">+923332044280 FOR SINDH / BALOCHISTAN</span>
            <span className="block">+923332044350 FOR KPK</span>
            <span className="block text-slate-300">{settings.supportEmail || 'experts.aesthetic@outlook.com'}</span>
          </p>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-white mb-3">Departments</h3>
          <ul className="space-y-2 text-sm text-slate-300">
            {[
              ['All Products', '/products'],
              ['Skincare & Serums', '/category/serums'],
              ['Cosmetics', '/category/cosmetics'],
              ['Sunscreens & Acne Care', '/category/sunscreens'],
              ['Aesthetic Equipment', '/category/aesthetic-equipment'],
              ['Laser Machines', '/category/laser-machines'],
            ].map(([label, href]) => (
              <li key={href}>
                <a
                  href={href}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(href);
                  }}
                  className="hover:text-white transition-colors"
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-white mb-3">Customer Care &amp; Policies</h3>
          <ul className="space-y-2 text-sm text-slate-300">
            {[
              ['Order Tracking', '/track-order'],
              ['About Us', '/about'],
              ['Contact & Equipment Quotes', '/contact'],
              ['Frequently Asked Questions', '/faq'],
              ['Return & Refund Policy', '/return-and-refund-policy'],
              ['Privacy Policy', '/privacy-policy'],
              ['Terms & Conditions', '/terms-and-conditions'],
            ].map(([label, href]) => (
              <li key={href}>
                <a
                  href={href}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(href);
                  }}
                  className="hover:text-white transition-colors"
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-white mb-3">Clinical Dispatch Newsletter</h3>
          <p className="text-xs text-slate-300 mb-3">
            Receive restock notices, dermatology briefings, and clinic equipment promotions.
          </p>
          <form onSubmit={handleSubscribe} className="flex gap-2">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@clinic.pk"
              className="flex-1 min-w-0 bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-white/50"
            />
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 bg-white text-[#0F2342] text-xs font-semibold rounded-lg hover:bg-slate-100 whitespace-nowrap shrink-0"
            >
              Join
            </button>
          </form>
          <div className="mt-5 text-xs text-slate-400">
            Payments: COD · Bank Transfer · Raast · JazzCash · Easypaisa · Cards
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 py-5 px-4 sm:px-6 text-xs text-slate-400">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <span>© {new Date().getFullYear()} {settings.storeName}. All rights reserved. Currency: PKR.</span>
          <div className="flex items-center gap-4">
            <a href="/sitemap.xml" className="hover:text-white">
              Sitemap
            </a>
            <a
              href="/admin"
              onClick={(e) => {
                e.preventDefault();
                navigate('/admin');
              }}
              className="hover:text-white"
            >
              Admin Portal
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}

export function WhatsAppButton() {
  const { settings } = useMarketplace();
  const href = buildWhatsAppLink(
    settings.whatsappNumber || '+923443023399',
    `Assalam-o-Alaikum ${settings.storeName || 'Experts Aesthetic and Services'}, I would like product assistance or a clinic equipment quotation.`
  );

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="WhatsApp Customer Support"
      className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-emerald-700 text-white text-xs font-semibold shadow-lg hover:bg-emerald-800 transition-colors no-print"
    >
      <MessageCircle className="w-4 h-4" />
      <span className="hidden sm:inline">WhatsApp Support</span>
    </a>
  );
}
