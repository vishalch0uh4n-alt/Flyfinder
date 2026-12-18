import React, { useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Heart,
  Plane,
  Scale,
  Trash2,
} from 'lucide-react';
import {
  CategoryQualification,
  CurrencyCode,
  FlightOffer,
  FlightScoreBreakdown,
  FxRatesState,
} from '../types/flight';
import {
  ACCURACY_LABELS,
  formatMoney,
  getComparablePrice,
  getPricePerPassenger,
} from '../utils/comparisonEngine';
import { formatMinutesToDuration } from '../utils/flightParser';
import { resolveBookingUrl } from '../utils/flightLinks';

interface FlightCardProps {
  flight: FlightOffer;
  displayCurrency: CurrencyCode;
  fxRates: FxRatesState | null;
  scoreBreakdown?: FlightScoreBreakdown;
  qualifications?: CategoryQualification[];
  forceShowBreakdown?: boolean;
  isCheapest: boolean;
  isFastest: boolean;
  isBestValue: boolean;
  isSelectedForCompare: boolean;
  onToggleCompare: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onRemove: (id: string) => void;
}

export const FlightCard: React.FC<FlightCardProps> = ({
  flight,
  displayCurrency,
  fxRates,
  scoreBreakdown,
  qualifications = [],
  forceShowBreakdown = false,
  isCheapest,
  isFastest,
  isBestValue,
  isSelectedForCompare,
  onToggleCompare,
  onToggleFavorite,
  onRemove,
}) => {
  const [showBreakdown, setShowBreakdown] = useState(false);

  const originCode = (flight.originAirportCode || flight.originIata || '').trim().toUpperCase();
  const destCode = (flight.destinationAirportCode || flight.destinationIata || '').trim().toUpperCase();
  const hasRoute = Boolean(originCode && destCode);
  const hasDepDate = Boolean((flight.departureDate || '').trim());
  const routeDisplay = hasRoute
    ? `${flight.originAirport || originCode} → ${flight.destinationAirport || destCode}`
    : 'Route not specified';
  const directionDisplay =
    flight.tripDirection && flight.tripDirection !== 'unknown'
      ? flight.tripDirection === 'one-way'
        ? 'One-way'
        : flight.tripDirection === 'outbound'
          ? 'Outbound'
          : 'Return'
      : null;

  const accuracy = ACCURACY_LABELS[flight.accuracyStatus];
  const comparable = getComparablePrice(flight, displayCurrency, fxRates);
  const perPaxOriginal = getPricePerPassenger(flight);
  const resolvedLink = resolveBookingUrl(
    flight.bookingUrl,
    flight.provider,
    originCode || 'DEL',
    destCode || 'LHR',
    flight.departureDate,
    flight.returnDate
  );

  const categoryLabels =
    qualifications.length > 0
      ? qualifications.map((q) => q.label)
      : (() => {
          const fallback: string[] = [];
          if (isBestValue) fallback.push('Best Overall');
          if (isCheapest) fallback.push('Cheapest');
          if (isFastest) fallback.push('Fastest');
          if (flight.stops === 0) fallback.push('Direct');
          return fallback;
        })();

  const checkedDisplay = new Date(flight.lastCheckedAt).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const breakdownExpanded = forceShowBreakdown || showBreakdown;
  const scoreValue = scoreBreakdown?.overallScore ?? null;

  return (
    <article
      className={`bg-white rounded-xl border transition-colors p-5 ${
        isSelectedForCompare
          ? 'border-[#0F2547] ring-1 ring-[#0F2547]'
          : 'border-slate-200 hover:border-slate-300'
      }`}
    >
      {/* Top quiet metadata line */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-100 text-xs">
        <div className="flex flex-wrap items-center gap-2 text-slate-600">
          <span className={`font-semibold ${accuracy.toneClass}`}>{accuracy.label}</span>
          <span aria-hidden="true">·</span>
          <span>Checked {checkedDisplay}</span>
          <span aria-hidden="true">·</span>
          <span>Source: {flight.provider}</span>
          {directionDisplay && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-slate-700">{directionDisplay}</span>
            </>
          )}
          {categoryLabels.length > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-[#0F2547]">
                {categoryLabels.join(' · ')}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {scoreBreakdown && (
            <button
              type="button"
              onClick={() => setShowBreakdown((v) => !v)}
              aria-expanded={breakdownExpanded}
              className="h-8 px-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-[#0F2547] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <span className="font-mono-tabular">
                {scoreValue !== null ? `Score ${scoreValue}/100` : 'Score N/A'}
              </span>
              {!forceShowBreakdown &&
                (breakdownExpanded ? (
                  <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                ))}
            </button>
          )}

          <button
            type="button"
            onClick={() => onToggleFavorite(flight.id)}
            aria-label={
              flight.isFavorite
                ? `Remove ${flight.airline} ${originCode || 'origin'} to ${destCode || 'destination'} from favorites`
                : `Save ${flight.airline} ${originCode || 'origin'} to ${destCode || 'destination'} to favorites`
            }
            aria-pressed={Boolean(flight.isFavorite)}
            className={`p-2 rounded-lg border transition-colors ${
              flight.isFavorite
                ? 'border-rose-200 bg-rose-50 text-rose-600'
                : 'border-slate-200 text-slate-500 hover:text-rose-600 hover:border-slate-300'
            }`}
          >
            <Heart
              className={`w-4 h-4 ${flight.isFavorite ? 'fill-current' : ''}`}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={() => onToggleCompare(flight.id)}
            aria-label={`${isSelectedForCompare ? 'Remove' : 'Select'} ${flight.airline} for comparison`}
            aria-pressed={isSelectedForCompare}
            className={`h-8 px-3 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
              isSelectedForCompare
                ? 'bg-[#0F2547] text-white border-[#0F2547]'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <Scale className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isSelectedForCompare ? 'Comparing' : 'Compare'}</span>
          </button>

          <button
            type="button"
            onClick={() => onRemove(flight.id)}
            aria-label={`Delete ${flight.airline} ${flight.flightNumber || ''} result`}
            className="p-2 rounded-lg border border-slate-200 text-slate-400 hover:text-red-600 hover:border-red-200 transition-colors"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Main Flight Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        {/* Airline & Route Info */}
        <div className="lg:col-span-3">
          <div className="text-base font-bold text-slate-900">
            {flight.airline}
            {flight.flightNumber && (
              <span className="ml-1.5 text-xs font-mono-tabular font-semibold text-slate-500">
                {flight.flightNumber}
              </span>
            )}
          </div>
          <div className="mt-1 text-xs font-medium text-slate-700">
            {routeDisplay}
          </div>
          <div className="mt-0.5 text-xs text-slate-500 font-mono-tabular">
            {hasDepDate ? `Departs ${flight.departureDate}` : 'Date not specified'}
            {flight.arrivalDate && flight.arrivalDate !== flight.departureDate
              ? ` · Arrives ${flight.arrivalDate}`
              : ''}
          </div>
          {(!hasRoute || !hasDepDate) && (
            <div className="mt-1 text-[11px] font-medium text-amber-700">
              {!hasRoute && !hasDepDate
                ? 'Missing route & date metadata'
                : !hasRoute
                  ? 'Missing route metadata'
                  : 'Missing departure date'}
            </div>
          )}
          <div className="mt-1.5 text-xs text-slate-600">
            Baggage:{' '}
            <span className="font-medium text-slate-800">{flight.baggageAllowance}</span>
          </div>
        </div>

        {/* Schedule & Duration Timeline */}
        <div className="lg:col-span-5 flex items-center gap-4">
          <div className="text-left">
            <div className="text-xl font-bold font-mono-tabular text-slate-900">
              {flight.departureTime || '—'}
            </div>
            <div className="text-xs font-mono-tabular text-slate-500">{originCode || '—'}</div>
          </div>

          <div className="flex-1 flex flex-col items-center min-w-[110px]">
            <div className="text-xs font-mono-tabular font-medium text-slate-600">
              {flight.durationMinutes > 0
                ? formatMinutesToDuration(flight.durationMinutes)
                : 'Duration N/A'}
            </div>
            <div className="w-full flex items-center gap-1.5 my-1">
              <div className="h-px flex-1 bg-slate-300" />
              <Plane className="w-3.5 h-3.5 text-[#0F2547]" aria-hidden="true" />
              <div className="h-px flex-1 bg-slate-300" />
            </div>
            <div className="text-xs text-slate-600">
              {flight.stops < 0
                ? 'Stops N/A'
                : flight.stops === 0
                  ? 'Non-stop'
                  : `${flight.stops} ${flight.stops === 1 ? 'stop' : 'stops'}`}
            </div>
          </div>

          <div className="text-right">
            <div className="text-xl font-bold font-mono-tabular text-slate-900">
              {flight.arrivalTime || '—'}
            </div>
            <div className="text-xs font-mono-tabular text-slate-500">
              {destCode || '—'}
            </div>
          </div>
        </div>

        {/* Pricing + Book Action */}
        <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col xl:flex-row items-start sm:items-center lg:items-end xl:items-center justify-between lg:justify-end gap-4 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100">
          <div className="text-left lg:text-right">
            <div className="text-2xl font-extrabold font-mono-tabular text-[#0F2547]">
              {formatMoney(flight.totalPrice, flight.currency)}
            </div>
            {comparable.isConverted && (
              <div className="text-xs font-mono-tabular text-slate-600">
                ≈ {formatMoney(comparable.amount, comparable.currency)} ({fxRates?.source})
              </div>
            )}
            <div className="text-xs font-mono-tabular text-slate-500 mt-0.5">
              {formatMoney(perPaxOriginal, flight.currency)} / passenger ({flight.passengersCount} pax)
            </div>
          </div>

          <a
            href={resolvedLink.url}
            target="_blank"
            rel="noopener noreferrer"
            className="h-10 px-4 rounded-lg bg-[#0F2547] hover:bg-[#173566] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <span>Book Flight</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* Expandable / Recommended Score Breakdown & Trade-offs */}
      {scoreBreakdown && breakdownExpanded && (
        <div className="mt-4 pt-4 border-t border-slate-200 bg-slate-50/70 rounded-lg p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Transparent Score Breakdown ({scoreValue !== null ? `${scoreValue}/100` : 'Score withheld'})
              </h4>
              <p className="text-xs text-slate-600 mt-0.5">
                Calculated strictly from {scoreBreakdown.availableCriteriaCount} of{' '}
                {scoreBreakdown.totalCriteriaCount} measurable attributes. Does not represent live availability or booking confidence.
              </p>
            </div>
            {scoreBreakdown.missingCriteria.length > 0 && (
              <span className="text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded px-2.5 py-1">
                Missing (not scored): {scoreBreakdown.missingCriteria.join(', ')}
              </span>
            )}
          </div>

          {scoreBreakdown.insufficientData && scoreBreakdown.insufficientReason && (
            <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              {scoreBreakdown.insufficientReason}
            </div>
          )}

          {/* Individual Criterion Score Bars */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {scoreBreakdown.criteria.map((c) => (
              <div
                key={c.key}
                className="rounded-lg border border-slate-200 bg-white p-3 flex flex-col justify-between gap-1.5"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-semibold text-slate-800">{c.label}</span>
                  <span className="text-xs font-mono-tabular font-bold text-[#0F2547]">
                    {c.available && c.rawScore !== null ? `${c.rawScore}/100` : 'Missing'}
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded overflow-hidden">
                  <div
                    className={`h-full rounded ${
                      !c.available
                        ? 'bg-slate-200'
                        : (c.rawScore ?? 0) >= 75
                          ? 'bg-emerald-600'
                          : (c.rawScore ?? 0) >= 45
                            ? 'bg-[#0F2547]'
                            : 'bg-amber-500'
                    }`}
                    style={{ width: `${c.available && c.rawScore !== null ? Math.max(6, c.rawScore) : 0}%` }}
                  />
                </div>
                <div className="text-[11px] text-slate-500 leading-snug">{c.detail}</div>
                <div className="text-[11px] font-mono-tabular text-slate-400">
                  {c.available
                    ? `Weight ${Math.round(c.effectiveWeight * 100)}% (+${c.weightedPoints.toFixed(1)} pts)`
                    : 'Weight redistributed (0 pts)'}
                </div>
              </div>
            ))}
          </div>

          {/* Qualification reasons + Summary + Trade-offs */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1.5">
              <div className="font-semibold text-slate-800">Why this score &amp; qualification</div>
              {qualifications.length > 0 ? (
                <ul className="space-y-1 text-slate-700 list-disc pl-4">
                  {qualifications.map((q) => (
                    <li key={q.category}>
                      <span className="font-semibold text-[#0F2547]">{q.label}:</span> {q.reason}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-slate-600">
                  Does not lead any recommendation category; listed for comparison only.
                </p>
              )}
              {scoreBreakdown.summaryReasons.length > 0 && (
                <ul className="space-y-1 text-slate-600 list-disc pl-4 pt-1">
                  {scoreBreakdown.summaryReasons.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="font-semibold text-slate-800 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" aria-hidden="true" />
                <span>Disadvantages &amp; trade-offs</span>
              </div>
              {scoreBreakdown.tradeOffs.length > 0 ? (
                <ul className="space-y-1 text-slate-600 list-disc pl-4">
                  {scoreBreakdown.tradeOffs.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-slate-600">
                  No major fare, duration, baggage, or missing-data trade-offs identified against your logged offers.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Bottom disclaimer / layover note */}
      <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <span>
          {flight.layoverNote ||
            flight.notes ||
            'Confirm final fare, taxes, and seat availability on the booking provider.'}
        </span>
        <span>
          {flight.isFlightSpecificUrl
            ? 'Flight-specific booking link'
            : `Opens ${flight.provider} route search`}
        </span>
      </div>
    </article>
  );
};
