import React from 'react';
import { ExternalLink, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { SearchQuery } from '../types/flight';
import { buildProviderSearchLinks } from '../utils/flightLinks';

interface BookingLinksProps {
  query: SearchQuery;
  hasSearched: boolean;
  onQuickAddFromProvider: (providerName: string) => void;
}

export const BookingLinks: React.FC<BookingLinksProps> = ({
  query,
  hasSearched,
  onQuickAddFromProvider,
}) => {
  const links = buildProviderSearchLinks(query);

  if (links.length === 0) {
    return (
      <section
        aria-labelledby="provider-links-heading"
        className="bg-white rounded-xl border border-slate-200 p-6"
      >
        <h2 id="provider-links-heading" className="text-lg font-bold text-slate-900">
          External Flight Search Providers
        </h2>
        <p className="mt-1.5 text-sm text-slate-600">
          Select your departure airport, destination airport, and travel dates above to generate direct search links for Google Flights, Skyscanner, Kayak, MakeMyTrip, ixigo, and official airline websites.
        </p>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="provider-links-heading"
      className="bg-white rounded-xl border border-slate-200 p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <h2 id="provider-links-heading" className="text-lg font-bold text-slate-900">
            External Flight Search Portals
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            FlyFinder opens pre-filled search links on external booking sites in new tabs without fetching live prices automatically. Confirm final fares, taxes, and any provider fees directly on the booking site.
          </p>
        </div>
        {hasSearched && (
          <div className="text-xs text-slate-500 font-mono-tabular">
            {query.origin?.iata} → {query.destination?.iata} · {query.departureDate}
            {query.tripType === 'round_trip' && query.returnDate ? ` / ${query.returnDate}` : ''}
          </div>
        )}
      </div>

      <div className="mt-5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {links.map((link) => (
          <article
            key={link.id}
            className="rounded-lg border border-slate-200 p-4 flex flex-col justify-between gap-4 hover:border-slate-300 transition-colors bg-slate-50/40"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">{link.name}</h3>
                <span className="inline-flex items-center gap-1 text-xs text-slate-500 whitespace-nowrap">
                  {link.supportsDirectParams ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                      <span>Search link ready</span>
                    </>
                  ) : (
                    <>
                      <ShieldAlert className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                      <span>Provider homepage</span>
                    </>
                  )}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-600">{link.tagline}</p>
              <p className="mt-2.5 text-xs text-slate-500 font-mono-tabular leading-relaxed">
                {link.passedSummary}
              </p>
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-slate-200/70">
              <a
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 h-9 px-3 rounded-lg bg-[#0F2547] hover:bg-[#173566] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Search {link.name}</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={() => onQuickAddFromProvider(link.name)}
                className="h-9 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                Log Fare
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};
