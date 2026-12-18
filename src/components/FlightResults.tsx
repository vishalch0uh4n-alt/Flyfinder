import React, { useId, useState } from 'react';
import {
  Download,
  Filter,
  Info,
  Layers,
  PlaneTakeoff,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import {
  CategoryFilter,
  CurrencyCode,
  FlightFilters,
  FlightOffer,
  FxRatesState,
  PriceAccuracyStatus,
  RecommendationCategoryId,
  SortOption,
  TravellerProfile,
} from '../types/flight';
import {
  buildComparisonCsv,
  buildExportFilename,
  categorizeFlights,
  ComparisonGroup,
  downloadCsvFile,
  filterAndSortFlights,
  TRAVELLER_PROFILES,
} from '../utils/comparisonEngine';
import { FlightCard } from './FlightCard';

interface FlightResultsProps {
  allFlights: FlightOffer[];
  flights: FlightOffer[];
  comparisonGroups: ComparisonGroup[];
  activeGroup: ComparisonGroup | null;
  onSelectGroup: (groupKey: string) => void;
  filters: FlightFilters;
  sortBy: SortOption;
  displayCurrency: CurrencyCode;
  fxRates: FxRatesState | null;
  travellerProfile: TravellerProfile;
  selectedCompareIds: string[];
  onFiltersChange: (next: FlightFilters) => void;
  onSortChange: (sort: SortOption) => void;
  onDisplayCurrencyChange: (c: CurrencyCode) => void;
  onTravellerProfileChange: (profile: TravellerProfile) => void;
  onToggleCompare: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onRemoveFlight: (id: string) => void;
  onClearAllFlights: () => void;
  onSaveComparison: () => void;
  onJumpToManualEntry: () => void;
}

export const FlightResults: React.FC<FlightResultsProps> = ({
  allFlights,
  flights,
  comparisonGroups,
  activeGroup,
  onSelectGroup,
  filters,
  sortBy,
  displayCurrency,
  fxRates,
  travellerProfile,
  selectedCompareIds,
  onFiltersChange,
  onSortChange,
  onDisplayCurrencyChange,
  onTravellerProfileChange,
  onToggleCompare,
  onToggleFavorite,
  onRemoveFlight,
  onClearAllFlights,
  onSaveComparison,
  onJumpToManualEntry,
}) => {
  const sortId = useId();
  const stopsId = useId();
  const accuracyId = useId();
  const currencyId = useId();
  const airlineFilterId = useId();
  const profileId = useId();
  const groupSelectId = useId();

  const [exportMessage, setExportMessage] = useState<{
    tone: 'success' | 'warning';
    text: string;
  } | null>(null);

  const categories = categorizeFlights(flights, displayCurrency, fxRates, travellerProfile);
  const visibleFlights = filterAndSortFlights(
    flights,
    filters,
    sortBy,
    displayCurrency,
    fxRates,
    travellerProfile
  );
  const activeProfile = TRAVELLER_PROFILES[travellerProfile];

  const handleExportFiltered = () => {
    if (visibleFlights.length === 0) {
      setExportMessage({
        tone: 'warning',
        text: 'No flights match the current filters or group to export. Adjust filters or use "Export All CSV".',
      });
      return;
    }
    const filename = buildExportFilename('filtered-comparison');
    const csv = buildComparisonCsv(visibleFlights, {
      displayCurrency,
      fxRates,
      travellerProfile,
      categories,
    });
    downloadCsvFile(filename, csv);
    setExportMessage({
      tone: 'success',
      text: `Exported ${visibleFlights.length} filtered flight ${visibleFlights.length === 1 ? 'offer' : 'offers'} to ${filename}.`,
    });
  };

  const handleExportAll = () => {
    if (allFlights.length === 0) {
      setExportMessage({
        tone: 'warning',
        text: 'No saved flight offers available to export yet.',
      });
      return;
    }
    const filename = buildExportFilename('all-offers');
    const csv = buildComparisonCsv(allFlights, {
      displayCurrency,
      fxRates,
      travellerProfile,
    });
    downloadCsvFile(filename, csv);
    setExportMessage({
      tone: 'success',
      text: `Exported all ${allFlights.length} saved flight ${allFlights.length === 1 ? 'offer' : 'offers'} to ${filename}.`,
    });
  };

  const categoryTabs: Array<{ id: CategoryFilter; label: string }> = [
    { id: 'all', label: `All (${flights.length})` },
    { id: 'recommended', label: `Recommended (${categories.recommendedIds.size})` },
    { id: 'best_overall', label: 'Best Overall' },
    { id: 'cheapest', label: 'Cheapest' },
    { id: 'fastest', label: 'Fastest' },
    { id: 'best_direct', label: 'Best Direct' },
    { id: 'best_baggage', label: 'Best Baggage Value' },
    { id: 'best_comfort', label: 'Best Comfort' },
    { id: 'best_budget', label: 'Best Budget' },
    { id: 'direct', label: `Direct (${categories.directIds.size})` },
    { id: 'favorites', label: `Favorites (${flights.filter((f) => f.isFavorite).length})` },
  ];

  const emptyCategoryReason = (() => {
    if (filters.category === 'recommended' && categories.recommendedIds.size === 0) {
      return categories.currencyComparisonBlocked
        ? 'No offers qualify for Recommended: mixed currencies without active FX rates block price scoring, and remaining criteria did not yield a standalone winner.'
        : 'No offers currently qualify for a recommendation category. Add complete fare, duration, stop, or baggage details to evaluate offers.';
    }
    if (filters.category === 'direct' && categories.directIds.size === 0) {
      return 'No non-stop flights available in your logged offers.';
    }
    if (filters.category === 'favorites' && flights.every((f) => !f.isFavorite)) {
      return 'No flights saved to favorites yet. Click the heart icon on any offer card.';
    }
    const catKey: RecommendationCategoryId | null =
      filters.category === 'best_value'
        ? 'best_overall'
        : filters.category === 'best_overall' ||
            filters.category === 'cheapest' ||
            filters.category === 'fastest' ||
            filters.category === 'best_direct' ||
            filters.category === 'best_baggage' ||
            filters.category === 'best_comfort' ||
            filters.category === 'best_budget'
          ? filters.category
          : null;
    if (catKey && !categories.categoryWinners[catKey]) {
      return categories.categoryEmptyReasons[catKey] || 'No logged offer qualifies for this category.';
    }
    return null;
  })();

  return (
    <section aria-labelledby="results-heading" className="space-y-4">
      {/* Header & Actions */}
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 id="results-heading" className="text-lg font-bold text-slate-900">
              Flight Comparison Results
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Showing {visibleFlights.length} of {flights.length} offers in active group
              {allFlights.length > flights.length ? ` (${allFlights.length} total saved across groups)` : ''}
              {' · '}Relative 0–100 scores do not indicate live availability.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5">
              <label htmlFor={currencyId} className="text-xs font-medium text-slate-600">
                Currency
              </label>
              <select
                id={currencyId}
                value={displayCurrency}
                onChange={(e) => onDisplayCurrencyChange(e.target.value as CurrencyCode)}
                className="h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-xs font-mono-tabular font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0F2547]"
              >
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
                <option value="AED">AED</option>
                <option value="SGD">SGD (S$)</option>
              </select>
            </div>

            {allFlights.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={onSaveComparison}
                  className="h-9 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors whitespace-nowrap shrink-0"
                >
                  Save Snapshot
                </button>
                <button
                  type="button"
                  onClick={handleExportFiltered}
                  className="h-9 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Export Filtered CSV</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportAll}
                  className="h-9 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Export All CSV ({allFlights.length})</span>
                </button>
                <button
                  type="button"
                  onClick={onClearAllFlights}
                  className="h-9 px-3 rounded-lg border border-red-200 bg-white hover:bg-red-50 text-xs font-semibold text-red-600 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Clear All</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Export Feedback */}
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

        {/* Comparison Group Selector (Route + Direction + Date Isolation) */}
        {comparisonGroups.length > 0 && (
          <div className="mt-4 pt-4 border-t border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <Layers className="w-3.5 h-3.5 text-[#0F2547]" aria-hidden="true" />
                <label htmlFor={groupSelectId}>Comparison Group</label>
              </div>
              {comparisonGroups.length > 1 ? (
                <select
                  id={groupSelectId}
                  value={activeGroup?.key || ''}
                  onChange={(e) => onSelectGroup(e.target.value)}
                  className="h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#0F2547] focus:outline-none focus:ring-2 focus:ring-[#0F2547] max-w-full"
                >
                  {comparisonGroups.map((g) => (
                    <option key={g.key} value={g.key}>
                      {g.label}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="text-xs font-mono-tabular font-semibold text-[#0F2547] bg-slate-100 px-2.5 py-1 rounded">
                  {activeGroup?.label}
                </span>
              )}
            </div>

            {comparisonGroups.length > 1 && (
              <p className="text-xs text-slate-600 flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                <span>
                  Offers on different routes or outbound/return legs are grouped separately so comparisons stay apples-to-apples.
                </span>
              </p>
            )}
          </div>
        )}

        {/* Date / Missing Metadata Disclosures */}
        {(activeGroup?.hasMultipleDates ||
          categories.comparisonContext.missingRouteCount > 0 ||
          categories.comparisonContext.missingDateCount > 0) && (
          <div className="mt-3 space-y-2">
            {activeGroup?.hasMultipleDates && (
              <div
                role="status"
                className="rounded-lg border border-sky-200 bg-sky-50 px-3.5 py-2 text-xs text-sky-900"
              >
                Comparing flights across multiple departure dates on {activeGroup.routeKey} ({activeGroup.distinctDates.join(', ')}). Select a single-date group above to compare one exact travel date.
              </div>
            )}
            {(categories.comparisonContext.missingRouteCount > 0 ||
              categories.comparisonContext.missingDateCount > 0) && (
              <div
                role="status"
                className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-900"
              >
                Missing route or date metadata on{' '}
                {Math.max(
                  categories.comparisonContext.missingRouteCount,
                  categories.comparisonContext.missingDateCount
                )}{' '}
                offer(s). FlyFinder does not invent missing airports or travel dates.
              </div>
            )}
          </div>
        )}

        {/* Personalised Traveller Profile Selector */}
        <div className="mt-4 pt-4 border-t border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#0F2547]" aria-hidden="true" />
              <label htmlFor={profileId}>Traveller Profile</label>
            </div>
            <select
              id={profileId}
              value={travellerProfile}
              onChange={(e) => onTravellerProfileChange(e.target.value as TravellerProfile)}
              className="h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#0F2547] focus:outline-none focus:ring-2 focus:ring-[#0F2547]"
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
            {activeProfile.description} Switching profiles recalculates all 0–100 scores and the Best Overall pick.
          </p>
        </div>

        {/* Category Segmented Filter Tabs */}
        <div className="mt-4 pt-4 border-t border-slate-100 flex flex-col gap-3">
          <div
            className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg"
            role="tablist"
            aria-label="Flight categories"
          >
            {categoryTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={filters.category === tab.id}
                onClick={() => onFiltersChange({ ...filters, category: tab.id })}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  filters.category === tab.id
                    ? 'bg-[#0F2547] text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Sort & Attribute Filters */}
          <div className="flex flex-wrap items-center justify-end gap-2.5">
            <div className="flex items-center gap-1.5 w-full sm:w-auto">
              <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
              <label htmlFor={airlineFilterId} className="sr-only">
                Filter by airline or provider
              </label>
              <input
                id={airlineFilterId}
                type="text"
                value={filters.airlineQuery}
                onChange={(e) => onFiltersChange({ ...filters, airlineQuery: e.target.value })}
                placeholder="Filter airline..."
                className="h-9 w-full sm:w-40 px-2.5 rounded-lg border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F2547]"
              />
            </div>

            <div>
              <label htmlFor={stopsId} className="sr-only">
                Filter by stops
              </label>
              <select
                id={stopsId}
                value={filters.maxStops}
                onChange={(e) =>
                  onFiltersChange({
                    ...filters,
                    maxStops: e.target.value as FlightFilters['maxStops'],
                  })
                }
                className="h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0F2547]"
              >
                <option value="any">All stops</option>
                <option value="0">Non-stop only</option>
                <option value="1">Up to 1 stop</option>
                <option value="2">Up to 2 stops</option>
              </select>
            </div>

            <div>
              <label htmlFor={accuracyId} className="sr-only">
                Filter by source accuracy
              </label>
              <select
                id={accuracyId}
                value={filters.accuracyFilter}
                onChange={(e) =>
                  onFiltersChange({
                    ...filters,
                    accuracyFilter: e.target.value as 'all' | PriceAccuracyStatus,
                  })
                }
                className="h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0F2547]"
              >
                <option value="all">All sources</option>
                <option value="live">Live price</option>
                <option value="manual">Manually entered</option>
                <option value="estimated">Estimated</option>
                <option value="unverified">Unverified</option>
              </select>
            </div>

            <div>
              <label htmlFor={sortId} className="sr-only">
                Sort flights
              </label>
              <select
                id={sortId}
                value={sortBy}
                onChange={(e) => onSortChange(e.target.value as SortOption)}
                className="h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0F2547]"
              >
                <option value="best_value">Sort: Highest profile score</option>
                <option value="cheapest_total">Sort: Lowest total price</option>
                <option value="cheapest_per_pax">Sort: Lowest per passenger</option>
                <option value="fastest">Sort: Shortest duration</option>
                <option value="earliest_departure">Sort: Earliest departure</option>
              </select>
            </div>
          </div>
        </div>

        {categories.currencyComparisonBlocked && (
          <div
            role="status"
            className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900"
          >
            Offers use multiple currencies and live FX conversion is unavailable. Cross-currency Cheapest, Best Overall, Best Baggage Value, and Best Budget rankings are paused until currencies match or FX rates load.
          </div>
        )}
      </div>

      {/* Results List or Empty State */}
      {allFlights.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center">
          <div className="w-11 h-11 rounded-full bg-slate-100 text-[#0F2547] flex items-center justify-center mx-auto">
            <PlaneTakeoff className="w-5 h-5" aria-hidden="true" />
          </div>
          <h3 className="mt-3 text-base font-bold text-slate-900">
            No flight offers logged yet
          </h3>
          <p className="mt-1.5 text-sm text-slate-600 max-w-lg mx-auto">
            FlyFinder never fabricates fake flight prices. Open a live search on Google Flights, Skyscanner, Kayak, MakeMyTrip, or ixigo above, then paste or log the offers you want to compare.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onJumpToManualEntry}
              className="h-10 px-4 rounded-lg bg-[#0F2547] hover:bg-[#173566] text-white text-xs font-semibold transition-colors"
            >
              Add Manual Flight Offer
            </button>
          </div>
        </div>
      ) : visibleFlights.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center">
          <p className="text-sm font-semibold text-slate-800">
            {emptyCategoryReason || 'No flights match the active filters.'}
          </p>
          <button
            type="button"
            onClick={() =>
              onFiltersChange({
                category: 'all',
                maxStops: 'any',
                maxPrice: null,
                airlineQuery: '',
                accuracyFilter: 'all',
              })
            }
            className="mt-3 h-9 px-4 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Show All Offers in Group
          </button>
        </div>
      ) : (
        <div className="space-y-3" data-testid="flight-results-list">
          {visibleFlights.map((flight) => (
            <FlightCard
              key={flight.id}
              flight={flight}
              displayCurrency={displayCurrency}
              fxRates={fxRates}
              scoreBreakdown={categories.scoreBreakdownsById[flight.id]}
              qualifications={categories.qualificationsById[flight.id]}
              forceShowBreakdown={filters.category === 'recommended'}
              isCheapest={flight.id === categories.cheapestId}
              isFastest={flight.id === categories.fastestId}
              isBestValue={flight.id === categories.bestOverallId}
              isSelectedForCompare={selectedCompareIds.includes(flight.id)}
              onToggleCompare={onToggleCompare}
              onToggleFavorite={onToggleFavorite}
              onRemove={onRemoveFlight}
            />
          ))}
        </div>
      )}
    </section>
  );
};
