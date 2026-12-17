import React, { useState } from 'react';
import { ChevronDown, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { buildWhatsAppLink, PAKISTAN_CITIES } from '../lib/pakistan';
import { submitSupportInquiry } from '../services/firestoreService';
import { ProductCard } from '../components/ProductCard';

export function WishlistPage() {
  const { products, wishlistIds, navigate } = useMarketplace();
  const saved = products.filter((p) => wishlistIds.includes(p.id));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
      <div className="border-b border-slate-200 pb-5 mb-8">
        <h1 className="font-display text-4xl font-semibold text-[#0F2342]">Saved Wishlist</h1>
        <p className="text-sm text-slate-600 mt-1">{saved.length} saved items ready for checkout</p>
      </div>
      {saved.length === 0 ? (
        <div className="border border-slate-200 rounded-xl p-12 text-center bg-slate-50">
          <p className="text-sm text-slate-600 mb-5">Your wishlist is empty.</p>
          <button
            type="button"
            onClick={() => navigate('/products')}
            className="px-6 py-2.5 bg-[#0F2342] text-white text-sm font-semibold rounded-lg"
          >
            Explore Marketplace
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {saved.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}

export function AboutPage() {
  const { settings, navigate } = useMarketplace();
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-14 space-y-8">
      <div className="border-b border-slate-200 pb-6">
        <h1 className="font-display text-4xl font-semibold text-[#0F2342]">{settings.storeName}</h1>
      </div>
      <p className="text-base text-slate-700 leading-relaxed whitespace-pre-line">
        {settings.aboutUsContent ||
          'Established in 2007, Experts Group of Companies is a trusted importer and supplier of premium Dermatology & Aesthetic Equipment, Products, and Professional Supplies, sourced from reputable manufacturers around the world.\n\nWe are committed to delivering high-quality, reliable, and innovative solutions that meet internationally recognized standards, including FDA (USA), CE, and ISO certifications.\n\nOur core objective is to provide advanced technologies, research-driven products, and professional solutions that contribute to excellence in dermatology, medical aesthetics, skincare, and clinical practices.\n\nDriven by Innovation, Quality, Research, and Customer Satisfaction, we continuously strive to introduce advanced products and technologies from leading international markets, ensuring quality, reliability, and value for our customers.'}
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-4">
        <div className="border border-slate-200 rounded-xl p-5 bg-slate-50">
          <div className="text-2xl font-bold font-mono text-[#0F2342] tabular-nums">150+</div>
          <div className="text-xs text-slate-600 mt-1">Cities Served Across Pakistan</div>
        </div>
        <div className="border border-slate-200 rounded-xl p-5 bg-slate-50">
          <div className="text-2xl font-bold font-mono text-[#0F2342] tabular-nums">ISO 13485</div>
          <div className="text-xs text-slate-600 mt-1">Certified Medical Laser Fleet</div>
        </div>
        <div className="border border-slate-200 rounded-xl p-5 bg-slate-50">
          <div className="text-2xl font-bold font-mono text-[#0F2342] tabular-nums">100%</div>
          <div className="text-xs text-slate-600 mt-1">Batch-Verified Authentic Formulas</div>
        </div>
      </div>
      <div>
        <button
          type="button"
          onClick={() => navigate('/contact')}
          className="px-6 py-3 bg-[#0F2342] text-white text-sm font-semibold rounded-lg"
        >
          Contact Clinical Desk
        </button>
      </div>
    </div>
  );
}

export function ContactPage() {
  const { settings, user, showToast } = useMarketplace();
  const [form, setForm] = useState({
    name: user?.displayName || '',
    email: user?.email || '',
    phone: '',
    city: 'Lahore',
    subject: 'Aesthetic Equipment Quotation',
    message: '',
  });
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      await submitSupportInquiry({
        userId: user?.uid,
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        city: form.city,
        subject: form.subject.trim(),
        message: form.message.trim(),
      });
      setForm((f) => ({ ...f, message: '' }));
      showToast('Inquiry submitted. Our Pakistan desk will respond shortly.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to send inquiry.', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
      <div className="border-b border-slate-200 pb-6 mb-10">
        <h1 className="font-display text-4xl font-semibold text-[#0F2342]">Contact &amp; Clinic Quotations</h1>
        <p className="text-sm text-slate-600 mt-1">
          Reach our skincare specialists, order fulfillment desk, or medical laser engineering team.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-5">
          <div className="border border-slate-200 rounded-xl p-6 bg-slate-50 space-y-4">
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-[#0F2342] shrink-0 mt-0.5" />
              <div>
                <div className="text-sm font-semibold text-slate-900">Headquarters</div>
                <div className="text-xs text-slate-600 mt-0.5">{settings.headquartersAddress}</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="w-5 h-5 text-[#0F2342] shrink-0 mt-0.5" />
              <div>
                <div className="text-sm font-semibold text-slate-900">Phone</div>
                <div className="text-xs text-slate-600 mt-0.5">{settings.supportPhone}</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="w-5 h-5 text-[#0F2342] shrink-0 mt-0.5" />
              <div>
                <div className="text-sm font-semibold text-slate-900">Email</div>
                <div className="text-xs text-slate-600 mt-0.5">{settings.supportEmail}</div>
              </div>
            </div>
            <a
              href={buildWhatsAppLink(
                settings.whatsappNumber,
                'Assalam-o-Alaikum, I would like to request an aesthetic equipment quotation.'
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-emerald-700 text-white text-xs font-semibold rounded-lg hover:bg-emerald-800"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Chat on WhatsApp</span>
            </a>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="lg:col-span-7 border border-slate-200 rounded-xl p-6 sm:p-8 bg-white space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Full Name</label>
              <input
                type="text"
                required
                minLength={2}
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Email</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Phone / WhatsApp</label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                placeholder="0300-1234567"
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">City</label>
              <select
                value={form.city}
                onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
              >
                {PAKISTAN_CITIES.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Subject</label>
            <input
              type="text"
              required
              value={form.subject}
              onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Message / Equipment Model</label>
            <textarea
              rows={4}
              required
              minLength={5}
              value={form.message}
              onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={sending}
            className="px-6 py-3 bg-[#0F2342] text-white text-sm font-semibold rounded-lg hover:bg-[#193561]"
          >
            {sending ? 'Sending...' : 'Submit Inquiry'}
          </button>
        </form>
      </div>
    </div>
  );
}

export function FaqPage() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const faqs = [
    {
      q: 'Are all skincare and cosmetic products authentic and sealed?',
      a: 'Yes. Every item is sourced from authorized distributors or direct clinical laboratories with verifiable batch numbers and tamper-evident seals.',
    },
    {
      q: 'Which couriers do you use across Pakistan?',
      a: 'We dispatch nationwide via TCS, Leopards Courier, and M&P Express. Metro cities (Karachi, Lahore, Islamabad, Rawalpindi) deliver within 1–2 business days.',
    },
    {
      q: 'Which payment methods are supported?',
      a: 'We support Cash on Delivery (COD) and Direct Bank Transfer (IBFT) across Pakistan. JazzCash, Easypaisa, Raast, and Debit/Credit Cards become active automatically once merchant credentials are configured by the store administrator.',
    },
    {
      q: 'Do laser and aesthetic machines include clinic installation and warranty?',
      a: 'Yes. All Derma-Lase and HydraPulse equipment systems carry a 12-month warranty, voltage stabilization guidance for 220V/50Hz, and operator certification training.',
    },
    {
      q: 'How do I verify a manual Bank Transfer payment?',
      a: 'After selecting Bank Transfer at checkout, submit your IBFT transaction reference number. Our finance team verifies the deposit in the admin ledger and immediately dispatches your order.',
    },
  ];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14">
      <h1 className="font-display text-4xl font-semibold text-[#0F2342] mb-8">Frequently Asked Questions</h1>
      <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl bg-white">
        {faqs.map((item, idx) => (
          <div key={idx} className="p-5">
            <button
              type="button"
              onClick={() => setOpenIdx(openIdx === idx ? null : idx)}
              className="w-full flex items-center justify-between gap-4 text-left text-sm font-semibold text-slate-900"
            >
              <span>{item.q}</span>
              <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${openIdx === idx ? 'rotate-180' : ''}`} />
            </button>
            {openIdx === idx && <p className="mt-3 text-sm text-slate-600 leading-relaxed">{item.a}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}

export function PolicyPage({ type }: { type: 'privacy' | 'terms' | 'returns' }) {
  const config = {
    privacy: {
      title: 'Privacy Policy',
      sections: [
        ['Data Protection', 'We collect only the customer name, phone number, email, and delivery address needed to fulfill orders via Pakistani couriers (TCS, Leopards, M&P) and verify payments.'],
        ['Security & Isolation', 'Customer profile records and order histories are strictly scoped to the authenticated account owner and authorized store administrators.'],
        ['Payment Credentials', 'Online payment sessions connect directly to official gateway APIs. Experts Aesthetic and Services does not store debit or credit card numbers on its servers.'],
      ],
    },
    terms: {
      title: 'Terms and Conditions',
      sections: [
        ['Pricing & Currency', 'All listed prices are in Pakistani Rupees (PKR). Server-side checkout verification confirms final pricing, coupon eligibility, and city shipping fees before order confirmation.'],
        ['Clinical Equipment Use', 'Medical aesthetic and laser devices are intended for operation by qualified dermatologists, licensed practitioners, and trained clinic technicians.'],
        ['Order Cancellation', 'Customers may cancel pending orders directly from their My Account dashboard prior to courier dispatch.'],
      ],
    },
    returns: {
      title: 'Return and Refund Policy',
      sections: [
        ['Eligible Returns (7 Days)', 'Unopened, sealed skincare and cosmetic items may be returned within 7 days of delivery if damaged in transit or incorrect SKU was dispatched.'],
        ['Non-Returnable Hygiene Items', 'For dermatological safety, opened serums, creams, lipsticks, and unsealed sterile RF/hydro-tips cannot be returned unless proven defective.'],
        ['Refund Timeline', 'Approved bank transfer or digital refunds are processed within 5–7 business days to your designated Pakistani IBAN or wallet account.'],
      ],
    },
  }[type];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14 space-y-6">
      <h1 className="font-display text-4xl font-semibold text-[#0F2342] border-b border-slate-200 pb-4">
        {config.title}
      </h1>
      {config.sections.map(([heading, body]) => (
        <section key={heading} className="space-y-2">
          <h2 className="text-lg font-semibold text-slate-900">{heading}</h2>
          <p className="text-sm text-slate-600 leading-relaxed">{body}</p>
        </section>
      ))}
    </div>
  );
}
