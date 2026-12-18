import { AIRPORTS } from '../data/airports';
import {
  CurrencyCode,
  FlightOffer,
  SavedComparisonRecord,
  SavedSearchRecord,
  SearchQuery,
  TravellerProfile,
  TripDirection,
} from '../types/flight';
import { resolveBookingUrl } from './flightLinks';

const KEYS = {
  HISTORY: 'flyfinder_search_history_v1',
  FLIGHTS: 'flyfinder_flights_v1',
  COMPARISONS: 'flyfinder_saved_comparisons_v1',
  DISPLAY_CURRENCY: 'flyfinder_display_currency_v1',
  LAST_QUERY: 'flyfinder_last_query_v1',
  TRAVELLER_PROFILE: 'flyfinder_traveller_profile_v1',
};

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return fallback;
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson<T>(key: string, value: T): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors safely
  }
}

function formatAirportFromCode(code: string): string {
  const upper = code.trim().toUpperCase();
  if (!upper) return '';
  const match = AIRPORTS.find((a) => a.iata.toUpperCase() === upper);
  return match ? `${match.city} (${match.iata})` : upper;
}

const VALID_DIRECTIONS: TripDirection[] = ['outbound', 'return', 'one-way', 'unknown'];

/**
 * Backward-compatible flight offer normalizer for old saved records.
 * Preserves all existing data and never fabricates missing routes, dates, or fares.
 */
export function normalizeFlightOffer(raw: Partial<FlightOffer>): FlightOffer {
  const originCode = String(raw.originAirportCode || raw.originIata || '')
    .trim()
    .toUpperCase();
  const destCode = String(raw.destinationAirportCode || raw.destinationIata || '')
    .trim()
    .toUpperCase();

  const originAirport =
    typeof raw.originAirport === 'string' && raw.originAirport.trim()
      ? raw.originAirport.trim()
      : formatAirportFromCode(originCode);
  const destinationAirport =
    typeof raw.destinationAirport === 'string' && raw.destinationAirport.trim()
      ? raw.destinationAirport.trim()
      : formatAirportFromCode(destCode);

  const rawDir = raw.tripDirection as TripDirection | undefined;
  const tripDirection: TripDirection =
    rawDir && VALID_DIRECTIONS.includes(rawDir) ? rawDir : 'unknown';

  const departureDate = typeof raw.departureDate === 'string' ? raw.departureDate.trim() : '';
  const arrivalDate =
    typeof raw.arrivalDate === 'string' && raw.arrivalDate.trim()
      ? raw.arrivalDate.trim()
      : undefined;
  const returnDate =
    typeof raw.returnDate === 'string' && raw.returnDate.trim()
      ? raw.returnDate.trim()
      : undefined;

  return {
    id: String(raw.id || `flight_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`),
    originAirport,
    originAirportCode: originCode,
    destinationAirport,
    destinationAirportCode: destCode,
    originIata: originCode,
    destinationIata: destCode,
    departureDate,
    arrivalDate,
    returnDate,
    tripDirection,
    airline: String(raw.airline || 'Unknown Airline'),
    flightNumber: typeof raw.flightNumber === 'string' && raw.flightNumber.trim() ? raw.flightNumber.trim() : undefined,
    departureTime: typeof raw.departureTime === 'string' && raw.departureTime.trim() ? raw.departureTime.trim() : '—',
    arrivalTime: typeof raw.arrivalTime === 'string' && raw.arrivalTime.trim() ? raw.arrivalTime.trim() : '—',
    durationMinutes: Number.isFinite(Number(raw.durationMinutes)) ? Number(raw.durationMinutes) : 0,
    stops: Number.isFinite(Number(raw.stops)) ? Number(raw.stops) : -1,
    layoverNote: typeof raw.layoverNote === 'string' && raw.layoverNote.trim() ? raw.layoverNote.trim() : undefined,
    totalPrice: Number.isFinite(Number(raw.totalPrice)) ? Number(raw.totalPrice) : 0,
    currency: (raw.currency as CurrencyCode) || 'INR',
    passengersCount: Math.max(1, Number(raw.passengersCount) || 1),
    baggageAllowance:
      typeof raw.baggageAllowance === 'string' && raw.baggageAllowance.trim()
        ? raw.baggageAllowance.trim()
        : 'Not specified',
    provider: typeof raw.provider === 'string' && raw.provider.trim() ? raw.provider.trim() : 'Manual Source',
    bookingUrl: typeof raw.bookingUrl === 'string' ? raw.bookingUrl : undefined,
    isFlightSpecificUrl: Boolean(raw.isFlightSpecificUrl),
    accuracyStatus: raw.accuracyStatus || 'unverified',
    lastCheckedAt: typeof raw.lastCheckedAt === 'string' && raw.lastCheckedAt ? raw.lastCheckedAt : new Date().toISOString(),
    notes: typeof raw.notes === 'string' && raw.notes.trim() ? raw.notes.trim() : undefined,
    isFavorite: Boolean(raw.isFavorite),
    isReferenceSample: Boolean(raw.isReferenceSample),
  };
}

export function loadSearchHistory(): SavedSearchRecord[] {
  return safeReadJson<SavedSearchRecord[]>(KEYS.HISTORY, []);
}

export function saveSearchHistory(records: SavedSearchRecord[]): void {
  safeWriteJson(KEYS.HISTORY, records.slice(0, 30));
}

export function loadFlights(): FlightOffer[] {
  const rawList = safeReadJson<Array<Partial<FlightOffer>>>(KEYS.FLIGHTS, []);
  if (!Array.isArray(rawList)) return [];
  return rawList.map(normalizeFlightOffer);
}

export function saveFlights(flights: FlightOffer[]): void {
  safeWriteJson(KEYS.FLIGHTS, flights);
}

export function loadSavedComparisons(): SavedComparisonRecord[] {
  const rawRecords = safeReadJson<SavedComparisonRecord[]>(KEYS.COMPARISONS, []);
  if (!Array.isArray(rawRecords)) return [];
  return rawRecords.map((rec) => ({
    ...rec,
    flights: Array.isArray(rec.flights) ? rec.flights.map(normalizeFlightOffer) : [],
  }));
}

export function saveSavedComparisons(records: SavedComparisonRecord[]): void {
  safeWriteJson(KEYS.COMPARISONS, records.slice(0, 20));
}

export function loadDisplayCurrency(): CurrencyCode {
  return safeReadJson<CurrencyCode>(KEYS.DISPLAY_CURRENCY, 'INR');
}

export function saveDisplayCurrency(currency: CurrencyCode): void {
  safeWriteJson(KEYS.DISPLAY_CURRENCY, currency);
}

export function loadLastQuery(): SearchQuery | null {
  return safeReadJson<SearchQuery | null>(KEYS.LAST_QUERY, null);
}

export function saveLastQuery(query: SearchQuery): void {
  safeWriteJson(KEYS.LAST_QUERY, query);
}

export function loadTravellerProfile(): TravellerProfile {
  const saved = safeReadJson<TravellerProfile>(KEYS.TRAVELLER_PROFILE, 'balanced');
  const valid: TravellerProfile[] = ['balanced', 'budget', 'comfort', 'time_saving', 'baggage'];
  return valid.includes(saved) ? saved : 'balanced';
}

export function saveTravellerProfile(profile: TravellerProfile): void {
  safeWriteJson(KEYS.TRAVELLER_PROFILE, profile);
}

function addDaysToIso(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * Generates explicitly marked reference sample rows ONLY when requested by the user
 * to evaluate comparison/charting workflows without typing multiple manual entries.
 * Clearly labeled as 'estimated' / 'unverified' and flagged with isReferenceSample: true.
 */
export function createReferenceSampleOffers(query: SearchQuery): FlightOffer[] {
  const orig = query.origin?.iata || 'DEL';
  const dest = query.destination?.iata || 'LHR';
  const origName = query.origin ? `${query.origin.city} (${orig})` : formatAirportFromCode(orig);
  const destName = query.destination ? `${query.destination.city} (${dest})` : formatAirportFromCode(dest);
  const depDate = query.departureDate || new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);
  const retDate = query.tripType === 'round_trip' ? query.returnDate : undefined;
  const tripDirection: TripDirection = query.tripType === 'one_way' ? 'one-way' : 'outbound';
  const pax = Math.max(1, query.adults + query.children);
  const now = new Date().toISOString();
  const baseCurrency: CurrencyCode = query.budgetCurrency || 'INR';

  const scale = baseCurrency === 'INR' ? 1 : baseCurrency === 'USD' ? 0.012 : 0.011;
  const roundAmt = (inrVal: number) =>
    baseCurrency === 'INR' ? Math.round(inrVal / 100) * 100 : Math.round(inrVal * scale);

  const specs = [
    {
      airline: 'Air India',
      flightNumber: 'AI-161',
      departureTime: '02:45',
      arrivalTime: '07:55',
      arrivalDate: depDate,
      durationMinutes: 580,
      stops: 0,
      totalPrice: roundAmt(48500 * pax),
      baggageAllowance: '23kg check-in + 7kg cabin',
      provider: 'Google Flights',
      accuracyStatus: 'estimated' as const,
      notes: 'Sample reference fare (not a live quote). Confirm current pricing on Google Flights.',
    },
    {
      airline: 'British Airways',
      flightNumber: 'BA-142',
      departureTime: '09:30',
      arrivalTime: '14:25',
      arrivalDate: depDate,
      durationMinutes: 565,
      stops: 0,
      totalPrice: roundAmt(54900 * pax),
      baggageAllowance: '23kg check-in + 7kg cabin',
      provider: 'Skyscanner',
      accuracyStatus: 'estimated' as const,
      notes: 'Sample reference fare (not a live quote). Fastest non-stop reference.',
    },
    {
      airline: 'Emirates',
      flightNumber: 'EK-511',
      departureTime: '04:15',
      arrivalTime: '13:40',
      arrivalDate: depDate,
      durationMinutes: 835,
      stops: 1,
      layoverNote: '1 stop in DXB (2h 40m)',
      totalPrice: roundAmt(42800 * pax),
      baggageAllowance: '30kg check-in + 7kg cabin',
      provider: 'Kayak',
      accuracyStatus: 'unverified' as const,
      notes: 'Sample reference fare (not a live quote). Verify layover & price on Kayak.',
    },
    {
      airline: 'IndiGo',
      flightNumber: '6E-1401',
      departureTime: '16:10',
      arrivalTime: '02:05',
      arrivalDate: addDaysToIso(depDate, 1),
      durationMinutes: 895,
      stops: 1,
      layoverNote: '1 stop in IST (3h 15m)',
      totalPrice: roundAmt(39400 * pax),
      baggageAllowance: '15kg check-in + 7kg cabin',
      provider: 'MakeMyTrip',
      accuracyStatus: 'unverified' as const,
      notes: 'Sample reference fare (not a live quote). Confirm baggage rules on MakeMyTrip.',
    },
  ];

  return specs.map((s, idx) => {
    const resolved = resolveBookingUrl(undefined, s.provider, orig, dest, depDate, retDate);
    return {
      id: `sample_${Date.now()}_${idx}`,
      originAirport: origName,
      originAirportCode: orig,
      destinationAirport: destName,
      destinationAirportCode: dest,
      originIata: orig,
      destinationIata: dest,
      departureDate: depDate,
      arrivalDate: s.arrivalDate,
      returnDate: retDate,
      tripDirection,
      airline: s.airline,
      flightNumber: s.flightNumber,
      departureTime: s.departureTime,
      arrivalTime: s.arrivalTime,
      durationMinutes: s.durationMinutes,
      stops: s.stops,
      layoverNote: s.layoverNote,
      totalPrice: s.totalPrice,
      currency: baseCurrency,
      passengersCount: pax,
      baggageAllowance: s.baggageAllowance,
      provider: s.provider,
      bookingUrl: resolved.url,
      isFlightSpecificUrl: resolved.isFlightSpecific,
      accuracyStatus: s.accuracyStatus,
      lastCheckedAt: now,
      notes: s.notes,
      isFavorite: false,
      isReferenceSample: true,
    };
  });
}
