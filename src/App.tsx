import React, { useCallback, useEffect, useState } from 'react';
import { BookingLinks } from './components/BookingLinks';
import { FlightComparison } from './components/FlightComparison';
import { FlightResults } from './components/FlightResults';
import { FlightSearchForm } from './components/FlightSearchForm';
import { FlightSourceManager } from './components/FlightSourceManager';
import { ManualFlightEntry } from './components/ManualFlightEntry';
import { PriceAnalysis } from './components/PriceAnalysis';
import { SearchHistory } from './components/SearchHistory';
import { AIRPORTS } from './data/airports';
import {
  CurrencyCode,
  FlightFilters,
  FlightOffer,
  FxRatesState,
  SavedComparisonRecord,
  SavedSearchRecord,
  SearchQuery,
  SortOption,
  TravellerProfile,
} from './types/flight';
import {
  buildComparisonGroups,
  getFlightDestinationCode,
  getFlightDirection,
  getFlightOriginCode,
} from './utils/comparisonEngine';
import {
  createReferenceSampleOffers,
  loadDisplayCurrency,
  loadFlights,
  loadLastQuery,
  loadSavedComparisons,
  loadSearchHistory,
  loadTravellerProfile,
  saveDisplayCurrency,
  saveFlights,
  saveLastQuery,
  saveSavedComparisons,
  saveSearchHistory,
  saveTravellerProfile,
} from './utils/storage';

function defaultDateOffset(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

const DEFAULT_ORIGIN = AIRPORTS.find((a) => a.iata === 'DEL') || AIRPORTS[0];
const DEFAULT_DEST = AIRPORTS.find((a) => a.iata === 'LHR') || AIRPORTS[1];

const INITIAL_QUERY: SearchQuery = {
  origin: DEFAULT_ORIGIN,
  destination: DEFAULT_DEST,
  departureDate: defaultDateOffset(14),
  returnDate: defaultDateOffset(21),
  tripType: 'round_trip',
  adults: 1,
  children: 0,
  infants: 0,
  travelClass: 'economy',
  directOnly: false,
  preferredAirlines: [],
  maxBudget: '',
  budgetCurrency: 'INR',
  flexibleDates: false,
  maxStops: 'any',
};

export default function App() {
  const [query, setQuery] = useState<SearchQuery>(() => loadLastQuery() || INITIAL_QUERY);
  const [hasSearched, setHasSearched] = useState(false);

  const [flights, setFlights] = useState<FlightOffer[]>(() => loadFlights());
  const [history, setHistory] = useState<SavedSearchRecord[]>(() => loadSearchHistory());
  const [savedComparisons, setSavedComparisons] = useState<SavedComparisonRecord[]>(() =>
    loadSavedComparisons()
  );
  const [displayCurrency, setDisplayCurrency] = useState<CurrencyCode>(() =>
    loadDisplayCurrency()
  );

  const [filters, setFilters] = useState<FlightFilters>({
    category: 'all',
    maxStops: 'any',
    maxPrice: null,
    airlineQuery: '',
    accuracyFilter: 'all',
  });
  const [sortBy, setSortBy] = useState<SortOption>('best_value');
  const [travellerProfile, setTravellerProfile] = useState<TravellerProfile>(() =>
    loadTravellerProfile()
  );
  const [selectedCompareIds, setSelectedCompareIds] = useState<string[]>([]);
  const [selectedGroupKey, setSelectedGroupKey] = useState<string>('');
  const [preselectedProvider, setPreselectedProvider] = useState<string | undefined>(undefined);
  const [isAddFlightOpen, setIsAddFlightOpen] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const [fxRates, setFxRates] = useState<FxRatesState | null>(null);
  const [fxLoading, setFxLoading] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const comparisonGroups = buildComparisonGroups(flights);
  const activeGroup = (() => {
    if (comparisonGroups.length === 0) return null;
    const exactMatch = comparisonGroups.find((g) => g.key === selectedGroupKey);
    if (exactMatch) return exactMatch;
    const origCode = query.origin?.iata?.toUpperCase();
    const destCode = query.destination?.iata?.toUpperCase();
    if (origCode && destCode) {
      const matchingRoute = comparisonGroups.find(
        (g) => g.originCode === origCode && g.destinationCode === destCode
      );
      if (matchingRoute) return matchingRoute;
    }
    return comparisonGroups[0];
  })();
  const activeGroupFlights = activeGroup ? activeGroup.flights : flights;

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((cur) => (cur === msg ? null : cur));
    }, 3500);
  };

  const fetchFxRates = useCallback(async () => {
    setFxLoading(true);
    try {
      const res = await fetch('/api/fx-rates');
      const data = (await res.json()) as FxRatesState;
      setFxRates(data);
    } catch {
      setFxRates({
        base: 'USD',
        rates: {},
        lastUpdatedAt: null,
        source: 'Unavailable',
        available: false,
        error: 'FX rate feed unreachable.',
      });
    } finally {
      setFxLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFxRates();
  }, [fetchFxRates]);

  useEffect(() => {
    saveFlights(flights);
  }, [flights]);

  useEffect(() => {
    saveSearchHistory(history);
  }, [history]);

  useEffect(() => {
    saveSavedComparisons(savedComparisons);
  }, [savedComparisons]);

  useEffect(() => {
    saveDisplayCurrency(displayCurrency);
  }, [displayCurrency]);

  useEffect(() => {
    saveTravellerProfile(travellerProfile);
  }, [travellerProfile]);

  const handleSearch = (validatedQuery: SearchQuery) => {
    setHasSearched(true);
    saveLastQuery(validatedQuery);
    setDisplayCurrency(validatedQuery.budgetCurrency);
    setFilters((prev) => ({
      ...prev,
      maxStops: validatedQuery.maxStops,
      maxPrice: validatedQuery.maxBudget ? Number(validatedQuery.maxBudget) : null,
    }));

    const label = `${validatedQuery.origin?.city} (${validatedQuery.origin?.iata}) → ${validatedQuery.destination?.city} (${validatedQuery.destination?.iata})`;
    const record: SavedSearchRecord = {
      id: `search_${Date.now()}`,
      createdAt: new Date().toISOString(),
      query: validatedQuery,
      label,
    };
    setHistory((prev) => [record, ...prev.filter((item) => item.label !== label || item.query.departureDate !== validatedQuery.departureDate)].slice(0, 30));

    const linksEl = document.getElementById('provider-links-section');
    if (linksEl) {
      linksEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleAddFlight = (offer: FlightOffer) => {
    setFlights((prev) => [offer, ...prev]);
    const orig = getFlightOriginCode(offer) || 'MISSING';
    const dest = getFlightDestinationCode(offer) || 'MISSING';
    const dir = getFlightDirection(offer);
    const dep = (offer.departureDate || '').trim() || 'MISSING_DATE';
    const exactKey = `${orig}-${dest}|${dir}|${dep}`;
    const allDatesKey = `${orig}-${dest}|${dir}|ALL_DATES`;
    if (selectedGroupKey !== allDatesKey) {
      setSelectedGroupKey(exactKey);
    }
    showToast(
      `Added ${offer.airline} (${orig} → ${dest}${offer.departureDate ? `, ${offer.departureDate}` : ''}) to your comparison list.`
    );
  };

  const handleLoadReferenceSample = () => {
    const samples = createReferenceSampleOffers(query);
    setFlights((prev) => {
      const nonSample = prev.filter((f) => !f.isReferenceSample);
      return [...samples, ...nonSample];
    });
    if (samples.length > 0) {
      const first = samples[0];
      setSelectedGroupKey(
        `${first.originIata}-${first.destinationIata}|${getFlightDirection(first)}|${first.departureDate}`
      );
    }
    showToast('Loaded 4 sample reference offers (marked Estimated / Unverified) for comparison testing.');
  };

  const handleToggleCompare = (id: string) => {
    setSelectedCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 4) {
        return [...prev.slice(1), id];
      }
      return [...prev, id];
    });
  };

  const handleToggleFavorite = (id: string) => {
    setFlights((prev) =>
      prev.map((f) => (f.id === id ? { ...f, isFavorite: !f.isFavorite } : f))
    );
  };

  const handleRemoveFlight = (id: string) => {
    setFlights((prev) => prev.filter((f) => f.id !== id));
    setSelectedCompareIds((prev) => prev.filter((x) => x !== id));
  };

  const handleClearAllFlights = () => {
    setFlights([]);
    setSelectedCompareIds([]);
    setSelectedGroupKey('');
  };

  const handleSaveComparison = () => {
    const targetFlights = activeGroupFlights.length > 0 ? activeGroupFlights : flights;
    if (targetFlights.length === 0) return;
    const orig = getFlightOriginCode(targetFlights[0]) || query.origin?.iata || 'UNK';
    const dest = getFlightDestinationCode(targetFlights[0]) || query.destination?.iata || 'UNK';
    const snap: SavedComparisonRecord = {
      id: `comp_${Date.now()}`,
      title: `${orig} → ${dest} Comparison (${targetFlights.length} offers)`,
      createdAt: new Date().toISOString(),
      routeLabel: `${orig} → ${dest}`,
      flights: targetFlights,
    };
    setSavedComparisons((prev) => [snap, ...prev]);
    showToast('Comparison snapshot saved to local history.');
  };

  const handleQuickAddFromProvider = (providerName: string) => {
    setPreselectedProvider(providerName);
    setIsAddFlightOpen(true);
  };

  const openAddFlightModal = () => {
    setIsAddFlightOpen(true);
  };

  const closeAddFlightModal = () => {
    setIsAddFlightOpen(false);
  };

  useEffect(() => {
    if (!isAddFlightOpen) return;
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsAddFlightOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.documentElement.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isAddFlightOpen]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar Contract: 3 zones (Wordmark — 5 nav links — 1 primary CTA) */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-xl font-extrabold tracking-tight text-[#0F2547] whitespace-nowrap shrink-0"
          >
            FlyFinder
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            <a
              href="#search-section"
              className="hover:text-[#0F2547] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Search
            </a>
            <a
              href="#comparison-matrix"
              className="hover:text-[#0F2547] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Compare
            </a>
            <a
              href="#price-analysis"
              className="hover:text-[#0F2547] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Analysis
            </a>
            <a
              href="#source-manager"
              className="hover:text-[#0F2547] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Sources
            </a>
            <a
              href="#search-history"
              className="hover:text-[#0F2547] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              History
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={openAddFlightModal}
              aria-haspopup="dialog"
              aria-expanded={isAddFlightOpen}
              className="h-9 px-4 rounded-lg bg-[#0F2547] hover:bg-[#173566] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Add Flight
            </button>
          </div>
        </div>
      </header>

      {/* Hero Search Band */}
      <section
        id="search-section"
        className="relative bg-[#0B1B36] text-white overflow-visible pb-10 pt-8 sm:pt-12"
      >
        {!heroImgFailed && (
          <img
            src="/src/assets/images/hero_flight_horizon_1797339007291.jpg"
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-45 pointer-events-none"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#08142B]/80 via-[#0B1B36]/80 to-[#0B1B36] pointer-events-none"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mb-6">
            <h1
              className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight"
              style={{ textWrap: 'balance' }}
            >
              Search external flight portals and compare offers side by side
            </h1>
            <p className="mt-2.5 text-sm sm:text-base text-slate-200 leading-relaxed">
              Open pre-filled searches across major booking websites, log or paste fares with clear source and timestamp labels, and compare total cost, duration, and baggage locally. Always confirm final prices, taxes, and provider fees on the booking site.
            </p>
          </div>

          <FlightSearchForm query={query} onChange={setQuery} onSearch={handleSearch} />
        </div>
      </section>

      {/* Main Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 space-y-8">
        {toastMessage && (
          <div
            role="status"
            className="rounded-lg border border-[#0F2547]/20 bg-white px-4 py-3 text-sm font-medium text-[#0F2547] shadow-sm"
          >
            {toastMessage}
          </div>
        )}

        <div id="provider-links-section" className="scroll-mt-20">
          <BookingLinks
            query={query}
            hasSearched={hasSearched}
            onQuickAddFromProvider={handleQuickAddFromProvider}
          />
        </div>

        {isAddFlightOpen ? (
          <section
            id="manual-entry"
            aria-labelledby="manual-entry-placeholder-heading"
            className="scroll-mt-20 bg-white rounded-xl border border-slate-200 p-6 flex flex-wrap items-center justify-between gap-4"
          >
            <div>
              <h2 id="manual-entry-placeholder-heading" className="text-lg font-bold text-slate-900">
                Manual Flight Entry &amp; Quick Paste
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                The flight entry form is currently open in the Add Flight dialog.
              </p>
            </div>
            <button
              type="button"
              onClick={openAddFlightModal}
              className="h-9 px-4 rounded-lg bg-[#0F2547] text-white text-xs font-semibold"
            >
              Open Form
            </button>
          </section>
        ) : (
          <ManualFlightEntry
            query={query}
            existingFlights={flights}
            preselectedProvider={preselectedProvider}
            onAddFlight={handleAddFlight}
            onLoadReferenceSample={handleLoadReferenceSample}
          />
        )}

        <FlightResults
          allFlights={flights}
          flights={activeGroupFlights}
          comparisonGroups={comparisonGroups}
          activeGroup={activeGroup}
          onSelectGroup={setSelectedGroupKey}
          filters={filters}
          sortBy={sortBy}
          displayCurrency={displayCurrency}
          fxRates={fxRates}
          travellerProfile={travellerProfile}
          selectedCompareIds={selectedCompareIds}
          onFiltersChange={setFilters}
          onSortChange={setSortBy}
          onDisplayCurrencyChange={setDisplayCurrency}
          onTravellerProfileChange={setTravellerProfile}
          onToggleCompare={handleToggleCompare}
          onToggleFavorite={handleToggleFavorite}
          onRemoveFlight={handleRemoveFlight}
          onClearAllFlights={handleClearAllFlights}
          onSaveComparison={handleSaveComparison}
          onJumpToManualEntry={openAddFlightModal}
        />

        <FlightComparison
          flights={activeGroupFlights}
          activeGroup={activeGroup}
          selectedIds={selectedCompareIds}
          displayCurrency={displayCurrency}
          fxRates={fxRates}
          travellerProfile={travellerProfile}
          onAddToCompare={(id) =>
            setSelectedCompareIds((prev) => (prev.includes(id) ? prev : [...prev, id]))
          }
          onRemoveFromCompare={(id) =>
            setSelectedCompareIds((prev) => prev.filter((x) => x !== id))
          }
          onClearCompare={() => setSelectedCompareIds([])}
        />

        <PriceAnalysis
          query={query}
          flights={activeGroupFlights}
          activeGroup={activeGroup}
          displayCurrency={displayCurrency}
          fxRates={fxRates}
          travellerProfile={travellerProfile}
          onTravellerProfileChange={setTravellerProfile}
        />

        <FlightSourceManager
          fxRates={fxRates}
          onRefreshFx={fetchFxRates}
          fxLoading={fxLoading}
        />

        <SearchHistory
          history={history}
          savedComparisons={savedComparisons}
          displayCurrency={displayCurrency}
          fxRates={fxRates}
          travellerProfile={travellerProfile}
          onLoadSearch={(savedQuery) => {
            setQuery(savedQuery);
            setDisplayCurrency(savedQuery.budgetCurrency);
            setFilters((prev) => ({
              ...prev,
              maxStops: savedQuery.maxStops,
              maxPrice: savedQuery.maxBudget ? Number(savedQuery.maxBudget) : null,
            }));
            setHasSearched(true);
            window.scrollTo({ top: 0, behavior: 'smooth' });
            showToast('Search parameters restored.');
          }}
          onDeleteSearch={(id) =>
            setHistory((prev) => prev.filter((item) => item.id !== id))
          }
          onClearHistory={() => setHistory([])}
          onLoadComparison={(snap) => {
            setFlights(snap.flights);
            setSelectedCompareIds([]);
            setSelectedGroupKey('');
            showToast(`Restored "${snap.title}".`);
          }}
          onDeleteComparison={(id) =>
            setSavedComparisons((prev) => prev.filter((c) => c.id !== id))
          }
        />
      </main>

      <footer className="bg-white border-t border-slate-200 py-6 mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>FlyFinder · Personal zero-subscription flight search &amp; price comparison engine</span>
          <span>Prices are never guaranteed until confirmed directly on the booking provider.</span>
        </div>
      </footer>

      {isAddFlightOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="manual-entry-heading"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              closeAddFlightModal();
            }
          }}
        >
          <div className="w-full max-w-6xl my-auto">
            <ManualFlightEntry
              query={query}
              existingFlights={flights}
              preselectedProvider={preselectedProvider}
              isModal
              onCloseModal={closeAddFlightModal}
              onAddFlight={handleAddFlight}
              onLoadReferenceSample={handleLoadReferenceSample}
            />
          </div>
        </div>
      )}
    </div>
  );
}
