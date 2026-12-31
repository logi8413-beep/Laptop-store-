import { Check, ExternalLink, MapPin, Minus, Phone, Clock } from 'lucide-react';
import type { Competitor } from '../types/store';
import { OUR_ADVANTAGES, STORE_INFO } from '../data/seedData';

interface CompetitorsViewProps {
  competitors: Competitor[];
  onGoToStore: () => void;
}

export function CompetitorsView({ competitors, onGoToStore }: CompetitorsViewProps) {
  return (
    <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-semibold text-[#2874F0]">
            Local Market Benchmark · Sion Koliwada & Mumbai
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
            Competitor Analysis Around Your Store
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
            Comparison of Perfect Computer in Sion Koliwada against nearby computer shops and Lamington Road dealers across warranty, online buying, COD delivery, and 3D hardware inspection.
          </p>
        </div>

        <a
          href={STORE_INFO.mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#2874F0] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] whitespace-nowrap"
        >
          <MapPin className="h-4 w-4" />
          Open Client Location on Maps
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      {/* Store Advantage Summary Strip */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Social Reach</p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {OUR_ADVANTAGES.followers}
          </p>
          <p className="mt-0.5 text-xs text-slate-600">Facebook followers driving demand</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Warranty Lead</p>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
            12 Months
          </p>
          <p className="mt-0.5 text-xs text-slate-600">2x–4x longer than local Sion shops</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Online Store + COD</p>
          <p className="mt-1 font-mono text-2xl font-bold text-[#2874F0] tabular-nums">
            Pan-India
          </p>
          <p className="mt-0.5 text-xs text-slate-600">Nearby rivals lack COD checkout</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Avg. Savings vs MRP</p>
          <p className="mt-1 font-mono text-2xl font-bold text-indigo-700 tabular-nums">
            Up to {OUR_ADVANTAGES.avgDiscountPercent}%
          </p>
          <p className="mt-0.5 text-xs text-slate-600">Direct imported business laptops</p>
        </div>
      </div>

      {/* Feature Matrix Table */}
      <div className="mt-8 overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-bold text-slate-900">
            Side-by-Side Feature & Pricing Position
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="px-5 py-3">Store / Competitor</th>
                <th className="px-4 py-3">Area</th>
                <th className="px-4 py-3 text-right">Distance</th>
                <th className="px-4 py-3 text-right">Warranty</th>
                <th className="px-4 py-3 text-right">Avg. Off MRP</th>
                <th className="px-4 py-3 text-center">Online Store</th>
                <th className="px-4 py-3 text-center">COD</th>
                <th className="px-4 py-3 text-center">3D Preview</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr className="bg-blue-50/70 font-semibold text-slate-900">
                <td className="px-5 py-3.5">{OUR_ADVANTAGES.name}</td>
                <td className="px-4 py-3.5 text-slate-700">{OUR_ADVANTAGES.area}</td>
                <td className="px-4 py-3.5 text-right font-mono tabular-nums">0 km</td>
                <td className="px-4 py-3.5 text-right font-mono text-emerald-700 tabular-nums">
                  {OUR_ADVANTAGES.warrantyMonths} mo
                </td>
                <td className="px-4 py-3.5 text-right font-mono tabular-nums">
                  {OUR_ADVANTAGES.avgDiscountPercent}%
                </td>
                <td className="px-4 py-3.5 text-center">
                  <Check className="mx-auto h-4 w-4 text-emerald-700" aria-label="Yes" />
                </td>
                <td className="px-4 py-3.5 text-center">
                  <Check className="mx-auto h-4 w-4 text-emerald-700" aria-label="Yes" />
                </td>
                <td className="px-4 py-3.5 text-center">
                  <Check className="mx-auto h-4 w-4 text-emerald-700" aria-label="Yes" />
                </td>
              </tr>

              {competitors.map((comp) => (
                <tr key={comp.id} className="hover:bg-slate-50/80">
                  <td className="px-5 py-3.5 font-medium text-slate-900">{comp.name}</td>
                  <td className="px-4 py-3.5 text-slate-600">{comp.area}</td>
                  <td className="px-4 py-3.5 text-right font-mono text-slate-700 tabular-nums">
                    {comp.distanceKm.toFixed(1)} km
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono text-slate-700 tabular-nums">
                    {comp.warrantyMonths} mo
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono text-slate-700 tabular-nums">
                    {comp.avgDiscountPercent}%
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    {comp.hasOnlineStore ? (
                      <Check className="mx-auto h-4 w-4 text-emerald-600" aria-label="Yes" />
                    ) : (
                      <Minus className="mx-auto h-4 w-4 text-slate-300" aria-label="No" />
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    {comp.hasCod ? (
                      <Check className="mx-auto h-4 w-4 text-emerald-600" aria-label="Yes" />
                    ) : (
                      <Minus className="mx-auto h-4 w-4 text-slate-300" aria-label="No" />
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    {comp.has3dPreview ? (
                      <Check className="mx-auto h-4 w-4 text-emerald-600" aria-label="Yes" />
                    ) : (
                      <Minus className="mx-auto h-4 w-4 text-slate-300" aria-label="No" />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Strategic Opportunity Breakdown */}
      <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
        {competitors.map((comp) => (
          <div key={comp.id} className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-base font-bold text-slate-900">{comp.name}</h3>
              <span className="font-mono text-xs text-slate-500 tabular-nums shrink-0">
                {comp.distanceKm.toFixed(1)} km away
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">{comp.area}</p>

            <div className="mt-4 space-y-2.5 text-sm">
              <div>
                <p className="text-xs font-semibold text-slate-500">Their Strength</p>
                <p className="mt-0.5 text-slate-700">{comp.strength}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-indigo-700">How Perfect Computer Wins</p>
                <p className="mt-0.5 text-slate-900 font-medium">{comp.gap}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Verified Store Location Card */}
      <div className="mt-8 rounded-xl border border-slate-200 bg-white p-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="space-y-1.5 text-sm text-slate-600">
          <h2 className="text-base font-bold text-slate-900">
            {STORE_INFO.name} — Flagship Store
          </h2>
          <p>{STORE_INFO.addressLine1}, {STORE_INFO.addressLine2}</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 pt-1 text-xs text-slate-700">
            <span className="inline-flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5 text-[#2874F0]" />
              {STORE_INFO.phoneDisplay} / {STORE_INFO.phoneAlt}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-[#2874F0]" />
              {STORE_INFO.hours}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onGoToStore}
          className="shrink-0 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
        >
          Browse Online Catalog
        </button>
      </div>
    </div>
  );
}
