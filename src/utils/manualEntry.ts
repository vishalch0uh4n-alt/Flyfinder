import {
  Airport,
  CurrencyCode,
  FlightOffer,
  PriceAccuracyStatus,
  SearchQuery,
  TripDirection,
} from '../types/flight';
import { resolveBookingUrl } from './flightLinks';
import { computeDurationFromTimes, parseDurationToMinutes } from './flightParser';

export interface ManualFlightDraft {
  airline: string;
  flightNumber: string;
  originAirport?: Airport | null;
  destinationAirport?: Airport | null;
  departureDate?: string;
  arrivalDate?: string;
  returnDate?: string;
  tripDirection?: TripDirection;
  departureTime: string;
  arrivalTime: string;
  durationText: string;
  stops: string;
  layoverNote: string;
  totalPrice: string;
  currency: CurrencyCode;
  farePassengersCount?: number;
  baggageAllowance: string;
  provider: string;
  bookingUrl: string;
  accuracyStatus: PriceAccuracyStatus;
  notes: string;
}

export type ManualFieldErrorKey =
  | 'airline'
  | 'originAirport'
  | 'destinationAirport'
  | 'departureDate'
  | 'arrivalDate'
  | 'returnDate'
  | 'durationText'
  | 'totalPrice'
  | 'bookingUrl'
  | 'form';

export interface AddFlightFlowState {
  isOpen: boolean;
  preselectedProvider?: string;
  flights: FlightOffer[];
}

export type BuildOfferResult =
  | { ok: true; offer: FlightOffer }
  | { ok: false; error: string; fieldErrors: Partial<Record<ManualFieldErrorKey, string>> };

function isValidIsoDate(val: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) return false;
  const [y, m, d] = val.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function buildOfferSignature(offer: Pick<
  FlightOffer,
  | 'airline'
  | 'flightNumber'
  | 'originIata'
  | 'destinationIata'
  | 'departureDate'
  | 'departureTime'
  | 'arrivalTime'
  | 'totalPrice'
  | 'currency'
  | 'provider'
  | 'tripDirection'
>): string {
  return [
    offer.airline.trim().toLowerCase(),
    (offer.flightNumber || '').trim().toUpperCase(),
    offer.originIata.trim().toUpperCase(),
    offer.destinationIata.trim().toUpperCase(),
    offer.departureDate.trim(),
    offer.departureTime.trim(),
    offer.arrivalTime.trim(),
    String(offer.totalPrice),
    offer.currency,
    offer.provider.trim().toLowerCase(),
    offer.tripDirection || 'unknown',
  ].join('|');
}

export function findDuplicateFlightOffer(
  candidate: FlightOffer,
  existingFlights: FlightOffer[]
): FlightOffer | undefined {
  const sig = buildOfferSignature(candidate);
  return existingFlights.find((f) => buildOfferSignature(f) === sig);
}

export function buildManualFlightOffer(
  draft: ManualFlightDraft,
  query: SearchQuery,
  existingFlights: FlightOffer[] = []
): BuildOfferResult {
  const fieldErrors: Partial<Record<ManualFieldErrorKey, string>> = {};

  if (!draft.airline.trim()) {
    fieldErrors.airline = 'Airline name is required.';
  }

  // Airport resolution: honor explicit draft.originAirport (including null when cleared), fallback to query only when omitted
  const originAirport =
    draft.originAirport !== undefined ? draft.originAirport : query.origin;
  const destinationAirport =
    draft.destinationAirport !== undefined ? draft.destinationAirport : query.destination;

  if (!originAirport) {
    fieldErrors.originAirport = 'Origin airport is required.';
  }
  if (!destinationAirport) {
    fieldErrors.destinationAirport = 'Destination airport is required.';
  } else if (
    originAirport &&
    originAirport.iata.toUpperCase() === destinationAirport.iata.toUpperCase()
  ) {
    fieldErrors.destinationAirport = 'Origin and destination airports cannot be identical.';
  }

  const depDate = (
    draft.departureDate !== undefined ? draft.departureDate : query.departureDate
  ).trim();
  if (!depDate || !isValidIsoDate(depDate)) {
    fieldErrors.departureDate = 'Enter a valid departure date (YYYY-MM-DD).';
  }

  const arrDate = (draft.arrivalDate || '').trim();
  if (arrDate) {
    if (!isValidIsoDate(arrDate)) {
      fieldErrors.arrivalDate = 'Enter a valid arrival date (YYYY-MM-DD).';
    } else if (depDate && isValidIsoDate(depDate) && arrDate < depDate) {
      fieldErrors.arrivalDate = 'Arrival date cannot precede departure date.';
    }
  }

  const retDateRaw =
    draft.returnDate !== undefined
      ? draft.returnDate.trim()
      : query.tripType === 'round_trip' &&
          draft.tripDirection !== 'one-way' &&
          draft.tripDirection !== 'return' &&
          (!depDate || !isValidIsoDate(depDate) || query.returnDate.trim() >= depDate)
        ? query.returnDate.trim()
        : '';
  if (retDateRaw) {
    if (!isValidIsoDate(retDateRaw)) {
      fieldErrors.returnDate = 'Enter a valid return date (YYYY-MM-DD).';
    } else if (depDate && isValidIsoDate(depDate) && retDateRaw < depDate) {
      fieldErrors.returnDate = 'Return date cannot precede departure date.';
    }
  }

  const numericPrice = Number(draft.totalPrice);
  if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
    fieldErrors.totalPrice = 'Enter a valid price greater than 0.';
  }

  let parsedMins = 0;
  if (draft.durationText.trim()) {
    const parsedDur = parseDurationToMinutes(draft.durationText.trim());
    if (!parsedDur) {
      fieldErrors.durationText =
        'Enter duration like "5h 15m" or "155m", or leave it blank.';
    } else {
      parsedMins = parsedDur;
    }
  } else {
    parsedMins = computeDurationFromTimes(draft.departureTime, draft.arrivalTime) || 0;
  }

  const trimmedUrl = draft.bookingUrl.trim();
  if (trimmedUrl) {
    try {
      const parsedUrl = new URL(trimmedUrl);
      if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
        fieldErrors.bookingUrl = 'Booking URL must start with http:// or https://.';
      }
    } catch {
      fieldErrors.bookingUrl =
        'Enter a valid booking URL (e.g. https://...) or leave it blank.';
    }
  }

  const firstError = Object.values(fieldErrors)[0];
  if (firstError) {
    return { ok: false, error: firstError, fieldErrors };
  }

  const originIata = originAirport!.iata.toUpperCase();
  const destinationIata = destinationAirport!.iata.toUpperCase();
  const originAirportLabel = `${originAirport!.city} (${originIata})`;
  const destinationAirportLabel = `${destinationAirport!.city} (${destinationIata})`;
  const retDate = retDateRaw || undefined;
  const pax =
    draft.farePassengersCount && draft.farePassengersCount > 0
      ? draft.farePassengersCount
      : Math.max(1, query.adults + query.children);

  const tripDirection: TripDirection =
    draft.tripDirection || (query.tripType === 'one_way' ? 'one-way' : 'outbound');

  const resolved = resolveBookingUrl(
    trimmedUrl,
    draft.provider,
    originIata,
    destinationIata,
    depDate,
    retDate
  );

  const numericStops = Number(draft.stops);
  const normalizedStops =
    Number.isFinite(numericStops) && numericStops >= 0 ? numericStops : -1;

  const offer: FlightOffer = {
    id: `flight_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    originAirport: originAirportLabel,
    originAirportCode: originIata,
    destinationAirport: destinationAirportLabel,
    destinationAirportCode: destinationIata,
    originIata,
    destinationIata,
    departureDate: depDate,
    arrivalDate: arrDate || undefined,
    returnDate: retDate,
    tripDirection,
    airline: draft.airline.trim(),
    flightNumber: draft.flightNumber.trim() || undefined,
    departureTime: draft.departureTime.trim() || '—',
    arrivalTime: draft.arrivalTime.trim() || '—',
    durationMinutes: parsedMins,
    stops: normalizedStops,
    layoverNote: draft.layoverNote.trim() || undefined,
    totalPrice: numericPrice,
    currency: draft.currency,
    passengersCount: pax,
    baggageAllowance: draft.baggageAllowance.trim() || 'Not specified',
    provider: draft.provider.trim() || 'Manual Source',
    bookingUrl: resolved.url,
    isFlightSpecificUrl: resolved.isFlightSpecific,
    accuracyStatus: draft.accuracyStatus,
    lastCheckedAt: new Date().toISOString(),
    notes: draft.notes.trim() || undefined,
    isFavorite: false,
    isReferenceSample: false,
  };

  if (existingFlights.length > 0 && findDuplicateFlightOffer(offer, existingFlights)) {
    const dupMsg =
      'This exact flight offer is already logged. Edit the flight, time, provider, or price before saving again.';
    return {
      ok: false,
      error: dupMsg,
      fieldErrors: { form: dupMsg },
    };
  }

  return { ok: true, offer };
}

export function openAddFlightDialog(
  state: AddFlightFlowState,
  provider?: string
): AddFlightFlowState {
  return {
    ...state,
    isOpen: true,
    preselectedProvider: provider ?? state.preselectedProvider,
  };
}

export function cancelAddFlightDialog(state: AddFlightFlowState): AddFlightFlowState {
  return {
    ...state,
    isOpen: false,
  };
}

export function submitManualFlightOffer(
  state: AddFlightFlowState,
  draft: ManualFlightDraft,
  query: SearchQuery
):
  | { ok: true; offer: FlightOffer; state: AddFlightFlowState }
  | {
      ok: false;
      error: string;
      fieldErrors: Partial<Record<ManualFieldErrorKey, string>>;
      state: AddFlightFlowState;
    } {
  const result = buildManualFlightOffer(draft, query, state.flights);
  if (!result.ok) {
    return { ok: false, error: result.error, fieldErrors: result.fieldErrors, state };
  }
  return {
    ok: true,
    offer: result.offer,
    state: {
      ...state,
      isOpen: false,
      flights: [result.offer, ...state.flights],
    },
  };
}
