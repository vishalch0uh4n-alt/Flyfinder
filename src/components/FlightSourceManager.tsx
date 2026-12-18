import React, { useId, useState } from 'react';
import { Globe, RefreshCw, ShieldCheck, ShieldX } from 'lucide-react';
import { FxRatesState } from '../types/flight';

interface FlightSourceManagerProps {
  fxRates: FxRatesState | null;
  onRefreshFx: () => void;
  fxLoading: boolean;
}

interface SourceCheckResult {
  url: string;
  robotsUrl?: string;
  robotsStatus?: number | null;
  httpStatus?: number;
  permitted: boolean;
  matchedRule?: string | null;
  reason: string;
  robotsPreview?: string;
  checkedAt?: string;
  error?: string;
}

const PROVIDER_POLICIES = [
  {
    name: 'Google Flights',
    method: 'Deep-link search + Manual / Paste import',
    policy: 'Automated scraping restricted by Terms of Service',
  },
  {
    name: 'Skyscanner',
    method: 'Deep-link search + Manual / Paste import',
    policy: 'Anti-bot protection & commercial API licensing',
  },
  {
    name: 'Kayak',
    method: 'Deep-link search + Manual / Paste import',
    policy: 'Automated extraction restricted by Terms of Service',
  },
  {
    name: 'MakeMyTrip & ixigo',
    method: 'Deep-link search + Manual / Paste import',
    policy: 'Bot protection / CAPTCHA; never bypassed by FlyFinder',
  },
  {
    name: 'Official Airline Sites',
    method: 'Direct carrier link',
    policy: 'Opens official carrier website directly in a new tab',
  },
];

export const FlightSourceManager: React.FC<FlightSourceManagerProps> = ({
  fxRates,
  onRefreshFx,
  fxLoading,
}) => {
  const urlInputId = useId();
  const [checkUrl, setCheckUrl] = useState('https://www.google.com/travel/flights');
  const [checking, setChecking] = useState(false);
  const [checkResult, setCheckResult] = useState<SourceCheckResult | null>(null);

  const handleCheckSource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkUrl.trim()) return;
    setChecking(true);
    setCheckResult(null);

    try {
      const res = await fetch('/api/check-source', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: checkUrl.trim() }),
      });
      const data = (await res.json()) as SourceCheckResult;
      if (!res.ok && data.error) {
        setCheckResult({
          url: checkUrl.trim(),
          permitted: false,
          reason: data.error,
        });
      } else {
        setCheckResult(data);
      }
    } catch {
      setCheckResult({
        url: checkUrl.trim(),
        permitted: false,
        reason: 'Could not reach the local compliance inspection endpoint.',
      });
    } finally {
      setChecking(false);
    }
  };

  return (
    <section
      id="source-manager"
      aria-labelledby="source-manager-heading"
      className="scroll-mt-20 bg-white rounded-xl border border-slate-200 p-6 space-y-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <h2 id="source-manager-heading" className="text-lg font-bold text-slate-900">
            Flight Source & Compliance Manager
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            FlyFinder operates with zero paid APIs and strictly respects website Terms of Service, robots.txt, and anti-bot protections.
          </p>
        </div>

        {/* FX Feed Status */}
        <div className="flex items-center gap-3 text-xs">
          <div className="text-right">
            <div className="font-semibold text-slate-800">
              {fxRates?.available
                ? `FX Live: ${fxRates.source}`
                : 'FX Rates: Original currency mode'}
            </div>
            <div className="text-slate-500 font-mono-tabular">
              {fxRates?.lastUpdatedAt
                ? `Updated ${new Date(fxRates.lastUpdatedAt).toLocaleTimeString()}`
                : 'No conversion rates cached'}
            </div>
          </div>
          <button
            type="button"
            onClick={onRefreshFx}
            disabled={fxLoading}
            aria-label="Refresh free currency exchange rates"
            className="h-9 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${fxLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Refresh FX</span>
          </button>
        </div>
      </div>

      {/* Provider Compliance Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
              <th className="py-2.5 pr-4">Provider</th>
              <th className="py-2.5 px-4">FlyFinder Method</th>
              <th className="py-2.5 pl-4">Automation Policy</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {PROVIDER_POLICIES.map((p) => (
              <tr key={p.name}>
                <td className="py-3 pr-4 font-semibold text-slate-900">{p.name}</td>
                <td className="py-3 px-4 text-xs text-slate-700">{p.method}</td>
                <td className="py-3 pl-4 text-xs text-slate-600">{p.policy}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Interactive robots.txt & Public Access Compliance Checker */}
      <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <Globe className="w-4 h-4 text-[#0F2547]" aria-hidden="true" />
          <span>Public Source & robots.txt Compliance Inspector</span>
        </h3>
        <p className="mt-1 text-xs text-slate-600">
          Test whether a public URL permits automated reading via its robots.txt and public HTTP headers without bypassing CAPTCHAs or logins.
        </p>

        <form onSubmit={handleCheckSource} className="mt-3 flex flex-col sm:flex-row gap-2.5">
          <label htmlFor={urlInputId} className="sr-only">
            Public URL to inspect
          </label>
          <input
            id={urlInputId}
            type="url"
            value={checkUrl}
            onChange={(e) => setCheckUrl(e.target.value)}
            placeholder="https://example.com/flights"
            className="flex-1 h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F2547]"
          />
          <button
            type="submit"
            disabled={checking}
            className="h-10 px-4 rounded-lg bg-[#0F2547] hover:bg-[#173566] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            {checking ? 'Checking...' : 'Check Compliance'}
          </button>
        </form>

        {checkResult && (
          <div className="mt-4 p-3.5 rounded-lg border border-slate-200 bg-white text-xs space-y-2">
            <div className="flex items-center gap-2 font-semibold">
              {checkResult.permitted ? (
                <>
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                  <span className="text-emerald-700">Permitted public access</span>
                </>
              ) : (
                <>
                  <ShieldX className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
                  <span className="text-amber-700">Automated extraction unavailable / restricted</span>
                </>
              )}
              {checkResult.checkedAt && (
                <span className="ml-auto text-slate-400 font-mono-tabular">
                  {new Date(checkResult.checkedAt).toLocaleTimeString()}
                </span>
              )}
            </div>
            <p className="text-slate-700 leading-relaxed">{checkResult.reason}</p>
            {checkResult.robotsUrl && (
              <div className="text-slate-500 font-mono-tabular">
                robots.txt: {checkResult.robotsUrl} (HTTP {checkResult.robotsStatus ?? 'N/A'})
                {checkResult.matchedRule ? ` · ${checkResult.matchedRule}` : ''}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
