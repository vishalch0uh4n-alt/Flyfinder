import React, { useState } from 'react';
import { Clock, Download, RotateCcw, Trash2 } from 'lucide-react';
import {
  CurrencyCode,
  FxRatesState,
  SavedComparisonRecord,
  SavedSearchRecord,
  SearchQuery,
  TravellerProfile,
} from '../types/flight';
import {
  buildComparisonCsv,
  buildExportFilename,
  downloadCsvFile,
} from '../utils/comparisonEngine';

interface SearchHistoryProps {
  history: SavedSearchRecord[];
  savedComparisons: SavedComparisonRecord[];
  displayCurrency?: CurrencyCode;
  fxRates?: FxRatesState | null;
  travellerProfile?: TravellerProfile;
  onLoadSearch: (query: SearchQuery) => void;
  onDeleteSearch: (id: string) => void;
  onClearHistory: () => void;
  onLoadComparison: (record: SavedComparisonRecord) => void;
  onDeleteComparison: (id: string) => void;
}

export const SearchHistory: React.FC<SearchHistoryProps> = ({
  history,
  savedComparisons,
  displayCurrency = 'INR',
  fxRates = null,
  travellerProfile = 'balanced',
  onLoadSearch,
  onDeleteSearch,
  onClearHistory,
  onLoadComparison,
  onDeleteComparison,
}) => {
  const [exportMessage, setExportMessage] = useState<{
    tone: 'success' | 'warning';
    text: string;
  } | null>(null);

  const handleExportSnapshot = (snap: SavedComparisonRecord) => {
    if (!snap.flights || snap.flights.length === 0) {
      setExportMessage({
        tone: 'warning',
        text: `"${snap.title}" contains no flight offers to export.`,
      });
      return;
    }
    const slug = snap.routeLabel.replace(/[^a-zA-Z0-9]+/g, '-').toLowerCase();
    const filename = buildExportFilename(`saved-${slug || 'snapshot'}`);
    const csv = buildComparisonCsv(snap.flights, {
      displayCurrency,
      fxRates,
      travellerProfile,
    });
    downloadCsvFile(filename, csv);
    setExportMessage({
      tone: 'success',
      text: `Exported ${snap.flights.length} offers from "${snap.title}" to ${filename}.`,
    });
  };

  const handleExportAllSaved = () => {
    const allArchivedFlights = savedComparisons.flatMap((s) => s.flights || []);
    if (allArchivedFlights.length === 0) {
      setExportMessage({
        tone: 'warning',
        text: 'No saved flight comparison snapshots available to export yet.',
      });
      return;
    }
    const filename = buildExportFilename('saved-comparisons');
    const csv = buildComparisonCsv(allArchivedFlights, {
      displayCurrency,
      fxRates,
      travellerProfile,
    });
    downloadCsvFile(filename, csv);
    setExportMessage({
      tone: 'success',
      text: `Exported ${allArchivedFlights.length} offers across ${savedComparisons.length} saved comparison(s) to ${filename}.`,
    });
  };

  return (
    <section
      id="search-history"
      aria-labelledby="history-heading"
      className="scroll-mt-20 bg-white rounded-xl border border-slate-200 p-6 space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <h2 id="history-heading" className="text-lg font-bold text-slate-900">
            Local Search History &amp; Saved Comparisons
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Stored privately in your browser&apos;s localStorage. No account or cloud database required.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportAllSaved}
            className="h-9 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export Saved CSV</span>
          </button>

          {history.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="h-9 px-3 rounded-lg border border-red-200 text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors whitespace-nowrap shrink-0"
            >
              Clear Search History
            </button>
          )}
        </div>
      </div>

      {exportMessage && (
        <div
          role="status"
          className={`rounded-lg border px-3 py-2 text-xs flex items-center justify-between gap-2 ${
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Searches */}
        <div>
          <h3 className="text-sm font-bold text-slate-900 mb-3">
            Previous Searches ({history.length})
          </h3>
          {history.length === 0 ? (
            <p className="text-sm text-slate-500 border border-slate-200 rounded-lg p-4">
              Your route searches will appear here automatically so you can revisit dates and passengers in one click.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {history.map((item) => (
                <li
                  key={item.id}
                  className="rounded-lg border border-slate-200 p-3.5 flex items-center justify-between gap-3 hover:border-slate-300 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 truncate">
                      {item.label}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500 font-mono-tabular flex items-center gap-1.5">
                      <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>
                        {item.query.departureDate}
                        {item.query.tripType === 'round_trip' && item.query.returnDate
                          ? ` – ${item.query.returnDate}`
                          : ' (One-way)'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {item.query.adults + item.query.children + item.query.infants} pax ·{' '}
                        {item.query.travelClass.replace('_', ' ')}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onLoadSearch(item.query)}
                      aria-label={`Reload search ${item.label}`}
                      className="h-8 px-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1"
                    >
                      <RotateCcw className="w-3 h-3" aria-hidden="true" />
                      <span>Load</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSearch(item.id)}
                      aria-label={`Delete search ${item.label}`}
                      className="p-2 rounded-lg border border-slate-200 text-slate-400 hover:text-red-600 hover:border-red-200"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Saved Comparison Snapshots */}
        <div>
          <h3 className="text-sm font-bold text-slate-900 mb-3">
            Saved Flight Comparisons ({savedComparisons.length})
          </h3>
          {savedComparisons.length === 0 ? (
            <p className="text-sm text-slate-500 border border-slate-200 rounded-lg p-4">
              Click &ldquo;Save Snapshot&rdquo; in Flight Comparison Results to archive a set of fares for later review or CSV export.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {savedComparisons.map((snap) => (
                <li
                  key={snap.id}
                  className="rounded-lg border border-slate-200 p-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 hover:border-slate-300 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 truncate">
                      {snap.title}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500 font-mono-tabular">
                      {snap.routeLabel} · {snap.flights.length} flights · Saved{' '}
                      {new Date(snap.createdAt).toLocaleDateString()}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleExportSnapshot(snap)}
                      aria-label={`Export CSV for ${snap.title}`}
                      className="h-8 px-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1"
                    >
                      <Download className="w-3 h-3" aria-hidden="true" />
                      <span>CSV</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onLoadComparison(snap)}
                      aria-label={`Restore comparison ${snap.title}`}
                      className="h-8 px-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1"
                    >
                      <RotateCcw className="w-3 h-3" aria-hidden="true" />
                      <span>Restore</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteComparison(snap.id)}
                      aria-label={`Delete comparison ${snap.title}`}
                      className="p-2 rounded-lg border border-slate-200 text-slate-400 hover:text-red-600 hover:border-red-200"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
};
