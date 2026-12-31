import { ExternalLink, MapPin, MessageCircle, Phone } from 'lucide-react';
import { STORE_INFO } from '../data/seedData';
import type { AppView } from '../types/store';
import { BrandMark } from './BrandMark';

interface FooterProps {
  onNavigate: (view: AppView) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="mt-14 border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="md:col-span-5">
            <div className="flex items-center gap-2.5">
              <BrandMark size={30} />
              <span className="font-display text-lg font-bold text-slate-900">
                {STORE_INFO.name}
              </span>
            </div>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-600">
              {STORE_INFO.addressLine1}, {STORE_INFO.addressLine2}. Open daily {STORE_INFO.hours}.
            </p>
            <div className="mt-4 flex flex-wrap gap-3 text-xs font-semibold">
              <a
                href={`https://wa.me/${STORE_INFO.whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-white hover:bg-emerald-700"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp {STORE_INFO.phoneDisplay}
              </a>
              <a
                href={STORE_INFO.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3.5 py-2 text-slate-700 hover:bg-slate-50"
              >
                <MapPin className="h-3.5 w-3.5" />
                Google Maps Directions
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-xs font-bold text-slate-900">Storefront</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <button type="button" onClick={() => onNavigate('store')} className="hover:text-[#2874F0]">
                  All Laptops & Desktops
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('competitors')} className="hover:text-[#2874F0]">
                  Competitor Analysis
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('account')} className="hover:text-[#2874F0]">
                  Login / Sign Up
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h3 className="text-xs font-bold text-slate-900">Buyer Assurance</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>12-Month Hardware Warranty (Refurbished A+)</li>
              <li>Pan-India Shipping · Cash on Delivery (COD)</li>
              <li>Free Same-Day Mumbai Store Pickup</li>
              <li className="inline-flex items-center gap-1.5 pt-1 font-medium text-slate-900">
                <Phone className="h-3.5 w-3.5 text-[#2874F0]" />
                {STORE_INFO.phoneDisplay} / {STORE_INFO.phoneAlt}
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t border-slate-100 pt-5 text-xs text-slate-500 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <span>© 2026 {STORE_INFO.name}, Sion Koliwada, Mumbai.</span>
          <span>{STORE_INFO.followers} · Trusted Computer Sales & Services</span>
        </div>
      </div>
    </footer>
  );
}
