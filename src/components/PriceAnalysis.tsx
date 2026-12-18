import React, { useId, useState } from 'react';
import { BarChart3, CalendarRange, Download, ExternalLink, TrendingDown } from 'lucide-react';
import {
  CurrencyCode,
  FlightOffer,
  FxRatesState,
  RecommendationCategoryId,
  SearchQuery,
  TravellerProfile,
} from '../types/flight';
import {
  ACCURACY_LABELS,
  buildComparisonCsv,
  buildExportFilename,
  categorizeFlights,
  ComparisonGroup,
  downloadCsvFile,
  formatMoney,
  getComparablePrice,
  RECOMMENDATION_CATEGORY_META,
  TRAVELLER_PROFILES,
} from '../utils/comparisonEngine';
import { buildProviderSearchLinks } from '../utils/flightLinks';
import { formatMinutesToDuration } from '../utils/flightParser';

interface PriceAnalysisProps {
  query: SearchQuery;
  flights: FlightOffer[];
  activeGroup?: ComparisonGroup | null;
  displayCurrency: CurrencyCode;
  fxRates: FxRatesState | null;
  travellerProfile: TravellerProfile;
  onTravellerProfileChange: (profile: TravellerProfile) => void;
}

function addDaysIso(isoDate: string, offset: number): string {
  const base = isoDate ? new Date(`${isoDate}T00:00:00Z`) : new Date();
  base.setUTCDate(base.getUTCDate() + offset);
  return base.toISOString().slice(0, 10);
}

const ORDERED_CATEGORY_IDS: RecommendationCategoryId[] = [
  'best_overall',
  'cheapest',
  'fastest',
  'best_direct',
  'best_baggage',
  'best_comfort',
  'best_budget',
];

export const PriceAnalysis: React.FC<PriceAnalysisProps> = ({
  query,
  flights,
  activeGroup,
  displayCurrency,
  fxRates,
  travellerProfile,
  onTravellerProfileChange,
}) => {
  const calcAId = useId();
  const calcBId = useId();
  const analysisProfileId = useId();

  const [compareAId, setCompareAId] = useState<string>('');
  const [compareBId, setCompareBId] = useState<string>('');
  const [exportMessage, setExportMessage] = useState<{
    tone: 'success' | 'warning';
    text: string;
  } | null>(null);

  const categories = categorizeFlights(flights, displayCurrency, fxRates, travellerProfile);
  const activeProfile = TRAVELLER_PROFILES[travellerProfile];
  const bestValueFlight = flights.find((f) => f.id === categories.bestOverallId);
  const cheapestFlight = flights.find((f) => f.id === categories.cheapestId);
  const fastestFlight = flights.find((f) => f.id === categories.fastestId);

  const selectedA = flights.find((f) => f.id === compareAId) || cheapestFlight || flights[0];
  const selectedB = flights.find((f) => f.id === compareBId) || flights[1] || flights[0];

  const handleExportAnalysis = () => {
    if (flights.length === 0) {
      setExportMessage({
        tone: 'warning',
        text: 'No flight offers in the active group to export.',
      });
      return;
    }
    const filename = buildExportFilename('price-analysis');
    const csv = buildComparisonCsv(flights, {
      displayCurrency,
      fxRates,
      travellerProfile,
      categories,
    });
    downloadCsvFile(filename, csv);
    setExportMessage({
      tone: 'success',
      text: `Exported ${flights.length} analyzed ${flights.length === 1 ? 'offer' : 'offers'} with scores & category matches to ${filename}.`,
    });
  };

  const comparableAmounts = flights.map((f) => ({
    flight: f,
    comp: getComparablePrice(f, displayCurrency, fxRates),
  }));
  const maxChartAmount = Math.max(
    1,
    ...comparableAmounts.map((item) => item.comp.amount)
  );

  // Flexible date matrix (±3 days around departure date)
  const baseDep =
    query.departureDate || new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);
  const flexDates = [-3, -2, -1, 0, 1, 2, 3].map((offset) => {
    const dep = addDaysIso(baseDep, offset);
    const ret =
      query.tripType === 'round_trip' && query.returnDate
        ? addDaysIso(query.returnDate, offset)
        : '';
    const matchingFlights = flights.filter((f) => f.departureDate === dep);
    const comparableOnDate =
      matchingFlights.length > 0 &&
      matchingFlights.every(
        (m) =>
          getComparablePrice(m, displayCurrency, fxRates).currency ===
          getComparablePrice(matchingFlights[0], displayCurrency, fxRates).currency
      );
    const lowest =
      comparableOnDate && matchingFlights.length > 0
        ? matchingFlights.reduce((min, cur) =>
            getComparablePrice(cur, displayCurrency, fxRates).amount <
            getComparablePrice(min, displayCurrency, fxRates).amount
              ? cur
              : min
          )
        : null;
    const links = buildProviderSearchLinks({
      ...query,
      departureDate: dep,
      returnDate: ret,
    });
    return {
      offset,
      dep,
      ret,
      lowest,
      googleUrl: links[0]?.url || '',
    };
  });

  // Price difference calculator math
  const compA = selectedA ? getComparablePrice(selectedA, displayCurrency, fxRates) : null;
  const compB = selectedB ? getComparablePrice(selectedB, displayCurrency, fxRates) : null;
  const calcDiff =
    compA && compB && compA.currency === compB.currency
      ? compB.amount - compA.amount
      : null;

  return (
    <section
      id="price-analysis"
      aria-labelledby="analysis-heading"
      className="scroll-mt-20 space-y-5"
    >
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <h2 id="analysis-heading" className="text-lg font-bold text-slate-900">
              Price Analysis, Category Recommendations &amp; Flexible Dates
              {activeGroup && (
                <span className="ml-2 text-xs font-mono-tabular font-semibold text-[#0F2547]">
                  ({activeGroup.shortLabel})
                </span>
              )}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Transparent 0–100 scoring, category winners, price-difference calculator, and ±3 day flexible date launcher based strictly on your logged offers.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {fxRates && (
              <div className="text-xs text-slate-500">
                {fxRates.available
                  ? `FX via ${fxRates.source}`
                  : 'FX feed offline — displaying original currencies'}
              </div>
            )}
            <button
              type="button"
              onClick={handleExportAnalysis}
              className="h-9 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export Analysis CSV</span>
            </button>
          </div>
        </div>

        {exportMessage && (
          <div
            role="status"
            className={`mt-3 rounded-lg border px-3 py-2 text-xs flex items-center justify-between gap-2 ${
              exportMessage.tone === 'warning'
                ? 'border-amber-200 bg-amber-50 text-amber-900'
                : 'border-emerald-200 bg-emerald-50 text-emerald-900'
            }`}
          >
            <span>{exportMessage.text}</span>
            <button
              type="button"
              onClick={() => setExportMessage(null)}
              className="text-xs font-semibold underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Profile Impact Bar */}
        <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <label htmlFor={analysisProfileId} className="text-xs font-semibold text-slate-700">
              Active Preference Profile
            </label>
            <select
              id={analysisProfileId}
              value={travellerProfile}
              onChange={(e) => onTravellerProfileChange(e.target.value as TravellerProfile)}
              className="h-8 px-2.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#0F2547] focus:outline-none focus:ring-2 focus:ring-[#0F2547]"
            >
              {Object.values(TRAVELLER_PROFILES).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
            <span className="text-xs font-mono-tabular text-slate-600">
              {activeProfile.impactSummary}
            </span>
          </div>
          <p className="text-xs text-slate-600">
            {activeProfile.description} Scores reflect logged offer attributes only—never live seat availability.
          </p>
        </div>

        {/* Top 3 Core Highlights */}
        {flights.length > 0 ? (
          <>
            <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-lg border border-slate-200 p-4 bg-slate-50/50">
                <div className="text-xs font-semibold text-emerald-700">Cheapest Offer</div>
                {cheapestFlight && !categories.currencyComparisonBlocked ? (
                  <>
                    <div className="mt-1 text-xl font-extrabold font-mono-tabular text-slate-900">
                      {formatMoney(cheapestFlight.totalPrice, cheapestFlight.currency)}
                    </div>
                    <div className="mt-1 text-xs text-slate-600">
                      {cheapestFlight.airline} ·{' '}
                      {cheapestFlight.durationMinutes > 0
                        ? formatMinutesToDuration(cheapestFlight.durationMinutes)
                        : 'Duration N/A'}{' '}
                      ·{' '}
                      {cheapestFlight.stops < 0
                        ? 'Stops N/A'
                        : cheapestFlight.stops === 0
                          ? 'Non-stop'
                          : `${cheapestFlight.stops} stop(s)`}
                    </div>
                    <div className="mt-1 text-[11px] text-slate-500">
                      {ACCURACY_LABELS[cheapestFlight.accuracyStatus].label} ·{' '}
                      {cheapestFlight.provider}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="mt-1 text-base font-bold text-slate-900">
                      Mixed currencies (FX required)
                    </div>
                    <div className="mt-1 text-xs text-slate-600">
                      Offers cannot be ranked on price across different currencies without active FX rates.
                    </div>
                  </>
                )}
              </div>

              <div className="rounded-lg border border-slate-200 p-4 bg-slate-50/50">
                <div className="text-xs font-semibold text-sky-700">Fastest Journey</div>
                {fastestFlight ? (
                  <>
                    <div className="mt-1 text-xl font-extrabold font-mono-tabular text-slate-900">
                      {formatMinutesToDuration(fastestFlight.durationMinutes)}
                    </div>
                    <div className="mt-1 text-xs text-slate-600">
                      {fastestFlight.airline} ·{' '}
                      {formatMoney(fastestFlight.totalPrice, fastestFlight.currency)} ·{' '}
                      {fastestFlight.provider}
                    </div>
                    <div className="mt-1 text-[11px] text-slate-500">
                      {ACCURACY_LABELS[fastestFlight.accuracyStatus].label}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="mt-1 text-base font-bold text-slate-900">
                      Duration not specified
                    </div>
                    <div className="mt-1 text-xs text-slate-600">
                      Add flight durations to identify the fastest itinerary.
                    </div>
                  </>
                )}
              </div>

              <div className="rounded-lg border border-[#0F2547]/20 p-4 bg-[#0F2547]/[0.03]">
                <div className="text-xs font-semibold text-[#0F2547] flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5">
                    <TrendingDown className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Best Overall ({activeProfile.shortLabel})</span>
                  </span>
                  {bestValueFlight &&
                    categories.scoreBreakdownsById[bestValueFlight.id]?.overallScore !== null && (
                      <span className="font-mono-tabular font-bold">
                        {categories.scoreBreakdownsById[bestValueFlight.id].overallScore}/100
                      </span>
                    )}
                </div>
                {bestValueFlight && !categories.currencyComparisonBlocked ? (
                  <>
                    <div className="mt-1 text-xl font-extrabold text-slate-900">
                      {bestValueFlight.airline}
                    </div>
                    <div className="mt-1 text-xs text-slate-600">
                      {formatMoney(bestValueFlight.totalPrice, bestValueFlight.currency)} ·{' '}
                      {bestValueFlight.durationMinutes > 0
                        ? formatMinutesToDuration(bestValueFlight.durationMinutes)
                        : 'Duration N/A'}{' '}
                      · {ACCURACY_LABELS[bestValueFlight.accuracyStatus].label}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="mt-1 text-base font-bold text-slate-900">
                      {categories.currencyComparisonBlocked
                        ? 'Mixed currencies (FX required)'
                        : 'Insufficient comparable data'}
                    </div>
                    <div className="mt-1 text-xs text-slate-600">
                      {categories.categoryEmptyReasons.best_overall}
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* 7 Distinct Recommendation Categories Breakdown */}
            <div className="mt-5">
              <h3 className="text-sm font-bold text-slate-900 mb-3">
                All Recommendation Categories ({activeProfile.label})
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {ORDERED_CATEGORY_IDS.map((catId) => {
                  const meta = RECOMMENDATION_CATEGORY_META[catId];
                  const winnerId = categories.categoryWinners[catId];
                  const winner = winnerId ? flights.find((f) => f.id === winnerId) : null;
                  const qual = winner
                    ? (categories.qualificationsById[winner.id] || []).find(
                        (q) => q.category === catId
                      )
                    : null;
                  const winnerScore = winner
                    ? categories.scoreBreakdownsById[winner.id]?.overallScore
                    : null;
                  const emptyReason = categories.categoryEmptyReasons[catId];

                  return (
                    <div
                      key={catId}
                      className="rounded-lg border border-slate-200 p-3.5 bg-white flex flex-col justify-between gap-2"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#0F2547]">{meta.label}</span>
                          {winner && winnerScore !== null && winnerScore !== undefined && (
                            <span className="text-[11px] font-mono-tabular font-semibold text-slate-600">
                              {winnerScore}/100
                            </span>
                          )}
                        </div>
                        {winner ? (
                          <>
                            <div className="mt-1 text-sm font-bold text-slate-900">
                              {winner.airline}{' '}
                              <span className="font-mono-tabular text-xs font-normal text-slate-500">
                                {winner.flightNumber || ''}
                              </span>
                            </div>
                            <div className="mt-0.5 text-xs font-mono-tabular text-slate-700">
                              {formatMoney(winner.totalPrice, winner.currency)} ·{' '}
                              {winner.durationMinutes > 0
                                ? formatMinutesToDuration(winner.durationMinutes)
                                : 'Duration N/A'}
                            </div>
                            <p className="mt-1.5 text-[11px] text-slate-600 leading-snug">
                              {qual?.reason || meta.description}
                            </p>
                          </>
                        ) : (
                          <p className="mt-2 text-xs text-slate-500 leading-snug">
                            {emptyReason || 'No qualifying flight.'}
                          </p>
                        )}
                      </div>
                      {winner && (
                        <div className="text-[11px] text-slate-400 pt-1 border-t border-slate-100">
                          {ACCURACY_LABELS[winner.accuracyStatus].label} · {winner.provider}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        ) : (
          <div className="mt-5 rounded-lg border border-slate-200 p-5 text-sm text-slate-600">
            Add or load flight offers to view price comparison charts, category winners, and 0–100 recommendation scores.
          </div>
        )}

        {/* Bar Chart + Price Difference Calculator */}
        {flights.length > 0 && (
          <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Bar Chart */}
            <div className="lg:col-span-7 border border-slate-200 rounded-lg p-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-[#0F2547]" aria-hidden="true" />
                  <span>Price Comparison Chart ({displayCurrency})</span>
                </h3>
                <span className="text-xs text-slate-500 font-mono-tabular">
                  {flights.length} offers
                </span>
              </div>
              {categories.currencyComparisonBlocked ? (
                <div className="space-y-3">
                  <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
                    Relative bar widths are hidden because logged offers use different currencies and live FX conversion is unavailable.
                  </p>
                  <div className="divide-y divide-slate-100">
                    {comparableAmounts.map(({ flight }) => (
                      <div
                        key={flight.id}
                        className="py-2 flex items-center justify-between text-xs"
                      >
                        <span className="font-semibold text-slate-800 truncate pr-2">
                          {flight.airline} ({flight.provider})
                        </span>
                        <span className="font-mono-tabular font-semibold text-slate-900 shrink-0">
                          {formatMoney(flight.totalPrice, flight.currency)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {comparableAmounts.map(({ flight, comp }) => {
                    const pct = Math.max(8, Math.round((comp.amount / maxChartAmount) * 100));
                    const isCheapest = flight.id === categories.cheapestId;
                    return (
                      <div key={flight.id} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-800 truncate pr-2">
                            {flight.airline} ({flight.provider})
                          </span>
                          <span className="font-mono-tabular font-semibold text-slate-900 shrink-0">
                            {formatMoney(comp.amount, comp.currency)}
                            {comp.isConverted ? ' (FX)' : ''}
                          </span>
                        </div>
                        <div className="w-full h-3 bg-slate-100 rounded-md overflow-hidden">
                          <div
                            className={`h-full rounded-md transition-all ${
                              isCheapest ? 'bg-emerald-600' : 'bg-[#0F2547]'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Price Difference Calculator */}
            <div className="lg:col-span-5 border border-slate-200 rounded-lg p-4 flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Price Difference Calculator
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Calculate exact savings or upgrade premium between any two logged flights.
                </p>

                <div className="mt-4 space-y-3">
                  <div>
                    <label
                      htmlFor={calcAId}
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Baseline Flight (A)
                    </label>
                    <select
                      id={calcAId}
                      value={selectedA?.id || ''}
                      onChange={(e) => setCompareAId(e.target.value)}
                      className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-900"
                    >
                      {flights.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.airline} ({formatMoney(f.totalPrice, f.currency)}) — {f.provider}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor={calcBId}
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Comparison Flight (B)
                    </label>
                    <select
                      id={calcBId}
                      value={selectedB?.id || ''}
                      onChange={(e) => setCompareBId(e.target.value)}
                      className="w-full h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-900"
                    >
                      {flights.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.airline} ({formatMoney(f.totalPrice, f.currency)}) — {f.provider}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100">
                {calcDiff === null ? (
                  <p className="text-xs text-slate-500">
                    Cannot compute difference across mismatched currencies while live FX conversion is unavailable.
                  </p>
                ) : (
                  <div>
                    <div className="text-xs text-slate-500">Difference (B minus A)</div>
                    <div className="mt-0.5 text-lg font-extrabold font-mono-tabular text-[#0F2547]">
                      {calcDiff === 0
                        ? 'Same price'
                        : calcDiff > 0
                          ? `+${formatMoney(calcDiff, compA!.currency)} more for B`
                          : `${formatMoney(Math.abs(calcDiff), compA!.currency)} cheaper on B`}
                    </div>
                    {selectedA &&
                      selectedB &&
                      selectedA.durationMinutes > 0 &&
                      selectedB.durationMinutes > 0 &&
                      selectedA.durationMinutes !== selectedB.durationMinutes && (
                        <div className="mt-1 text-xs text-slate-600 font-mono-tabular">
                          Time delta:{' '}
                          {Math.abs(selectedB.durationMinutes - selectedA.durationMinutes)} min{' '}
                          {selectedB.durationMinutes < selectedA.durationMinutes
                            ? 'faster on B'
                            : 'faster on A'}
                        </div>
                      )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Flexible Dates ±3 Days Strip */}
        <div className="mt-6 border border-slate-200 rounded-lg p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <CalendarRange className="w-4 h-4 text-[#0F2547]" aria-hidden="true" />
              <span>Flexible Dates (±3 Days Around {baseDep})</span>
            </h3>
            <span className="text-xs text-slate-500">
              Shows logged lowest fare per date or opens Google Flights directly
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
            {flexDates.map((slot) => (
              <div
                key={slot.dep}
                className={`rounded-lg border p-3 flex flex-col justify-between gap-2 ${
                  slot.offset === 0
                    ? 'border-[#0F2547] bg-[#0F2547]/[0.03]'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div>
                  <div className="text-xs font-mono-tabular font-semibold text-slate-900">
                    {slot.dep}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {slot.offset === 0
                      ? 'Selected date'
                      : slot.offset > 0
                        ? `+${slot.offset}d`
                        : `${slot.offset}d`}
                  </div>
                </div>

                <div className="text-xs font-mono-tabular">
                  {slot.lowest ? (
                    <span className="font-bold text-emerald-700">
                      {formatMoney(slot.lowest.totalPrice, slot.lowest.currency)}
                    </span>
                  ) : (
                    <span className="text-slate-400">No logged fare</span>
                  )}
                </div>

                {slot.googleUrl && (
                  <a
                    href={slot.googleUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[11px] font-semibold text-[#0F2547] hover:underline inline-flex items-center gap-1"
                  >
                    <span>Search on Google</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
