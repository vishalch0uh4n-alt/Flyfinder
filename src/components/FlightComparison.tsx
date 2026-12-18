import React, { useState } from 'react';
import { Download, ExternalLink, Scale, X } from 'lucide-react';
import { CurrencyCode, FlightOffer, FxRatesState, TravellerProfile } from '../types/flight';
import {
  ACCURACY_LABELS,
  buildComparisonCsv,
  buildExportFilename,
  calculatePriceDifference,
  categorizeFlights,
  ComparisonGroup,
  downloadCsvFile,
  formatMoney,
  formatTripDirectionLabel,
  getComparablePrice,
  getFlightDestinationCode,
  getFlightOriginCode,
  getPricePerPassenger,
  selectComparisonMatrixFlights,
} from '../utils/comparisonEngine';
import { resolveBookingUrl } from '../utils/flightLinks';
import { formatMinutesToDuration } from '../utils/flightParser';

interface FlightComparisonProps {
  flights: FlightOffer[];
  activeGroup?: ComparisonGroup | null;
  selectedIds: string[];
  displayCurrency: CurrencyCode;
  fxRates: FxRatesState | null;
  travellerProfile: TravellerProfile;
  onAddToCompare: (id: string) => void;
  onRemoveFromCompare: (id: string) => void;
  onClearCompare: () => void;
}

export const FlightComparison: React.FC<FlightComparisonProps> = ({
  flights,
  activeGroup,
  selectedIds,
  displayCurrency,
  fxRates,
  travellerProfile,
  onAddToCompare,
  onRemoveFromCompare,
  onClearCompare,
}) => {
  const [exportMessage, setExportMessage] = useState<{
    tone: 'success' | 'warning';
    text: string;
  } | null>(null);

  if (flights.length < 2) {
    return (
      <section
        id="comparison-matrix"
        aria-labelledby="compare-heading"
        className="scroll-mt-20 bg-white rounded-xl border border-slate-200 p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Scale className="w-5 h-5 text-[#0F2547]" aria-hidden="true" />
            <h2 id="compare-heading" className="text-lg font-bold text-slate-900">
              Side-by-Side Flight Comparison Matrix
            </h2>
          </div>
          {flights.length === 1 && (
            <button
              type="button"
              onClick={() => {
                const filename = buildExportFilename('matrix');
                downloadCsvFile(
                  filename,
                  buildComparisonCsv(flights, { displayCurrency, fxRates, travellerProfile })
                );
                setExportMessage({
                  tone: 'success',
                  text: `Exported 1 flight offer to ${filename}.`,
                });
              }}
              className="h-8 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export CSV</span>
            </button>
          )}
        </div>
        <p className="mt-2 text-sm text-slate-600">
          {activeGroup
            ? `Active group (${activeGroup.shortLabel}) has ${flights.length} offer. Log at least 2 offers on the same route and direction to unlock the side-by-side matrix.`
            : 'Log at least 2 flight offers on the same route to unlock the side-by-side comparison matrix, price difference calculator, and best-value winner breakdown.'}
        </p>
        {exportMessage && (
          <p className="mt-2 text-xs text-emerald-700" role="status">
            {exportMessage.text}
          </p>
        )}
      </section>
    );
  }

  // Always compute categories and cheapest baseline across ALL offers in this comparable group
  const allCategories = categorizeFlights(flights, displayCurrency, fxRates, travellerProfile);
  const groupSelectedIds = selectedIds.filter((id) => flights.some((f) => f.id === id));
  const selectedFlights = selectComparisonMatrixFlights(flights, groupSelectedIds, allCategories);
  const baselineCheapest = allCategories.cheapestId
    ? flights.find((f) => f.id === allCategories.cheapestId) || null
    : null;
  const baselineIncludedInMatrix = baselineCheapest
    ? selectedFlights.some((f) => f.id === baselineCheapest.id)
    : false;

  const handleExportMatrixCsv = () => {
    if (selectedFlights.length === 0) {
      setExportMessage({
        tone: 'warning',
        text: 'No offers selected in the comparison matrix to export.',
      });
      return;
    }
    const filename = buildExportFilename('comparison-matrix');
    const csv = buildComparisonCsv(selectedFlights, {
      displayCurrency,
      fxRates,
      travellerProfile,
      categories: allCategories,
    });
    downloadCsvFile(filename, csv);
    setExportMessage({
      tone: 'success',
      text: `Exported ${selectedFlights.length} matrix offers to ${filename}.`,
    });
  };

  return (
    <section
      id="comparison-matrix"
      aria-labelledby="compare-heading"
      className="scroll-mt-20 bg-white rounded-xl border border-slate-200 p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <h2 id="compare-heading" className="text-lg font-bold text-slate-900">
            Side-by-Side Flight Comparison Matrix
            {activeGroup && (
              <span className="ml-2 text-xs font-mono-tabular font-semibold text-[#0F2547]">
                ({activeGroup.shortLabel})
              </span>
            )}
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            {groupSelectedIds.length > 0
              ? `Comparing ${selectedFlights.length} custom-selected offers (price deltas measured against overall cheapest in group)`
              : `Auto-comparing key category leaders across ${flights.length} offers in group (Cheapest, Best Overall, Fastest, Best Direct)`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportMatrixCsv}
            className="h-8 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export Matrix CSV ({selectedFlights.length})</span>
          </button>
          {groupSelectedIds.length > 0 && (
            <button
              type="button"
              onClick={onClearCompare}
              className="h-8 px-3 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Reset to Auto Winners
            </button>
          )}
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

      {allCategories.currencyComparisonBlocked && (
        <div
          role="status"
          className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900"
        >
          Mixed currencies detected without live FX conversion. Price differences and overall cheapest baseline require matching currencies or active FX rates.
        </div>
      )}

      {activeGroup?.hasMultipleDates && (
        <div
          role="status"
          className="mt-4 rounded-lg border border-sky-200 bg-sky-50 px-3.5 py-2 text-xs text-sky-900"
        >
          Comparing offers across different departure dates ({activeGroup.distinctDates.join(', ')}). Check each column&apos;s Route &amp; Date row below.
        </div>
      )}

      {!allCategories.currencyComparisonBlocked &&
        baselineCheapest &&
        !baselineIncludedInMatrix && (
          <div
            role="status"
            className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700 flex flex-wrap items-center justify-between gap-2"
          >
            <span>
              Overall cheapest baseline:{' '}
              <strong className="text-slate-900">
                {baselineCheapest.airline} ({formatMoney(baselineCheapest.totalPrice, baselineCheapest.currency)})
              </strong>{' '}
              is outside your manual selection, and is still used as the baseline below.
            </span>
            <button
              type="button"
              onClick={() => onAddToCompare(baselineCheapest.id)}
              className="h-7 px-2.5 rounded border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-[#0F2547]"
            >
              Include Cheapest Column
            </button>
          </div>
        )}

      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[680px]">
          <thead>
            <tr className="border-b border-slate-200">
              <th className="py-3 pr-4 text-xs font-semibold text-slate-500 w-48">Metric</th>
              {selectedFlights.map((f) => {
                const origCode = getFlightOriginCode(f) || '—';
                const destCode = getFlightDestinationCode(f) || '—';
                return (
                  <th key={f.id} className="py-3 px-3 align-top">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-slate-900">{f.airline}</div>
                        <div className="text-xs font-mono-tabular text-slate-500">
                          {origCode} → {destCode}
                          {f.flightNumber ? ` · ${f.flightNumber}` : ''}
                        </div>
                      </div>
                      {groupSelectedIds.includes(f.id) && (
                        <button
                          type="button"
                          onClick={() => onRemoveFromCompare(f.id)}
                          aria-label={`Remove ${f.airline} from comparison matrix`}
                          className="p-1 text-slate-400 hover:text-slate-700 rounded"
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            <tr>
              <td className="py-3 pr-4 text-xs font-semibold text-slate-600">
                Route, Date &amp; Leg
              </td>
              {selectedFlights.map((f) => {
                const origCode = getFlightOriginCode(f);
                const destCode = getFlightDestinationCode(f);
                return (
                  <td key={f.id} className="py-3 px-3 text-xs text-slate-700">
                    <div className="font-medium">
                      {origCode && destCode ? `${origCode} → ${destCode}` : 'Route missing'}
                    </div>
                    <div className="font-mono-tabular text-[11px] text-slate-500">
                      {f.departureDate || 'Date missing'} · {formatTripDirectionLabel(f.tripDirection)}
                    </div>
                  </td>
                );
              })}
            </tr>

            <tr>
              <td className="py-3 pr-4 text-xs font-semibold text-slate-600">
                Recommendation Score
              </td>
              {selectedFlights.map((f) => {
                const bd = allCategories.scoreBreakdownsById[f.id];
                return (
                  <td key={f.id} className="py-3 px-3 font-mono-tabular text-xs font-bold text-[#0F2547]">
                    {bd?.overallScore !== null && bd?.overallScore !== undefined ? (
                      <span>{bd.overallScore} / 100</span>
                    ) : (
                      <span className="font-normal text-slate-500">
                        Withheld ({bd?.missingCriteria.length || 0} missing / blocked)
                      </span>
                    )}
                  </td>
                );
              })}
            </tr>

            <tr>
              <td className="py-3 pr-4 text-xs font-semibold text-slate-600">Category Match</td>
              {selectedFlights.map((f) => {
                const quals = allCategories.qualificationsById[f.id] || [];
                const tags = quals.map((q) => q.label);
                return (
                  <td key={f.id} className="py-3 px-3 text-xs font-semibold text-[#0F2547]">
                    {tags.length > 0
                      ? tags.join(' · ')
                      : allCategories.currencyComparisonBlocked
                        ? 'FX required for price rank'
                        : 'No category lead'}
                  </td>
                );
              })}
            </tr>

            <tr>
              <td className="py-3 pr-4 text-xs font-semibold text-slate-600">Total Price</td>
              {selectedFlights.map((f) => {
                const comp = getComparablePrice(f, displayCurrency, fxRates);
                return (
                  <td key={f.id} className="py-3 px-3 font-mono-tabular font-bold text-slate-900">
                    <div>{formatMoney(f.totalPrice, f.currency)}</div>
                    {comp.isConverted && (
                      <div className="text-xs font-normal text-slate-500">
                        ≈ {formatMoney(comp.amount, comp.currency)}
                      </div>
                    )}
                  </td>
                );
              })}
            </tr>

            <tr>
              <td className="py-3 pr-4 text-xs font-semibold text-slate-600">
                vs Overall Cheapest
                {baselineCheapest && !allCategories.currencyComparisonBlocked && (
                  <div className="text-[11px] font-normal text-slate-500">
                    Baseline: {baselineCheapest.airline} ({formatMoney(baselineCheapest.totalPrice, baselineCheapest.currency)})
                  </div>
                )}
              </td>
              {selectedFlights.map((f) => {
                if (allCategories.currencyComparisonBlocked || !baselineCheapest) {
                  return (
                    <td key={f.id} className="py-3 px-3 font-mono-tabular text-xs text-slate-500">
                      FX required to compare
                    </td>
                  );
                }
                const diff = calculatePriceDifference(
                  f,
                  baselineCheapest,
                  displayCurrency,
                  fxRates
                );
                return (
                  <td key={f.id} className="py-3 px-3 font-mono-tabular text-xs">
                    {!diff.comparable ? (
                      <span className="text-slate-500">Currency differs (FX offline)</span>
                    ) : diff.diffAmount === 0 ? (
                      <span className="font-semibold text-emerald-700">Baseline (Overall Cheapest)</span>
                    ) : (
                      <span className="text-amber-700 font-semibold">
                        +{formatMoney(diff.diffAmount, diff.currency)} (+
                        {diff.diffPercent.toFixed(1)}%)
                      </span>
                    )}
                  </td>
                );
              })}
            </tr>

            <tr>
              <td className="py-3 pr-4 text-xs font-semibold text-slate-600">Price / Passenger</td>
              {selectedFlights.map((f) => (
                <td key={f.id} className="py-3 px-3 font-mono-tabular text-slate-800">
                  {formatMoney(getPricePerPassenger(f), f.currency)}
                </td>
              ))}
            </tr>

            <tr>
              <td className="py-3 pr-4 text-xs font-semibold text-slate-600">Schedule</td>
              {selectedFlights.map((f) => (
                <td key={f.id} className="py-3 px-3 font-mono-tabular text-slate-800">
                  {f.departureTime || '—'} – {f.arrivalTime || '—'}
                </td>
              ))}
            </tr>

            <tr>
              <td className="py-3 pr-4 text-xs font-semibold text-slate-600">Journey Duration</td>
              {selectedFlights.map((f) => (
                <td key={f.id} className="py-3 px-3 font-mono-tabular text-slate-800">
                  {f.durationMinutes > 0
                    ? formatMinutesToDuration(f.durationMinutes)
                    : 'Duration N/A'}
                </td>
              ))}
            </tr>

            <tr>
              <td className="py-3 pr-4 text-xs font-semibold text-slate-600">Stops &amp; Layover</td>
              {selectedFlights.map((f) => (
                <td key={f.id} className="py-3 px-3 text-slate-800 text-xs">
                  <div className="font-medium">
                    {f.stops < 0
                      ? 'Not specified'
                      : f.stops === 0
                        ? 'Non-stop'
                        : `${f.stops} ${f.stops === 1 ? 'stop' : 'stops'}`}
                  </div>
                  {f.layoverNote && (
                    <div className="text-slate-500 mt-0.5">{f.layoverNote}</div>
                  )}
                </td>
              ))}
            </tr>

            <tr>
              <td className="py-3 pr-4 text-xs font-semibold text-slate-600">Baggage</td>
              {selectedFlights.map((f) => (
                <td key={f.id} className="py-3 px-3 text-xs text-slate-700">
                  {f.baggageAllowance || 'Not specified'}
                </td>
              ))}
            </tr>

            <tr>
              <td className="py-3 pr-4 text-xs font-semibold text-slate-600">
                Provider, Status &amp; Time
              </td>
              {selectedFlights.map((f) => (
                <td key={f.id} className="py-3 px-3 text-xs">
                  <div className="font-medium text-slate-800">{f.provider}</div>
                  <div className={ACCURACY_LABELS[f.accuracyStatus].toneClass}>
                    {ACCURACY_LABELS[f.accuracyStatus].label}
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono-tabular mt-0.5">
                    {new Date(f.lastCheckedAt).toLocaleString(undefined, {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                </td>
              ))}
            </tr>

            <tr>
              <td className="py-3 pr-4 text-xs font-semibold text-slate-600">Action</td>
              {selectedFlights.map((f) => {
                const resolved = resolveBookingUrl(
                  f.bookingUrl,
                  f.provider,
                  getFlightOriginCode(f) || 'DEL',
                  getFlightDestinationCode(f) || 'LHR',
                  f.departureDate,
                  f.returnDate
                );
                return (
                  <td key={f.id} className="py-3 px-3">
                    <a
                      href={resolved.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-8 px-3 rounded-lg bg-[#0F2547] hover:bg-[#173566] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <span>Book</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
};
