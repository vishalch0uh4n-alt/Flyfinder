export type TripType = 'round_trip' | 'one_way';

export type TravelClass = 'economy' | 'premium_economy' | 'business' | 'first';

export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP' | 'AED' | 'SGD';

export type PriceAccuracyStatus = 'live' | 'manual' | 'estimated' | 'unverified';

export interface Airport {
  iata: string;
  city: string;
  name: string;
  country: string;
  region: string;
}

export interface AirlineInfo {
  code: string;
  name: string;
  country: string;
  website: string;
  searchUrlTemplate?: string;
}

export interface SearchQuery {
  origin: Airport | null;
  destination: Airport | null;
  departureDate: string;
  returnDate: string;
  tripType: TripType;
  adults: number;
  children: number;
  infants: number;
  travelClass: TravelClass;
  directOnly: boolean;
  preferredAirlines: string[];
  maxBudget: string;
  budgetCurrency: CurrencyCode;
  flexibleDates: boolean;
  maxStops: 'any' | '0' | '1' | '2';
}

export type TripDirection = 'outbound' | 'return' | 'one-way' | 'unknown';

export interface FlightOffer {
  id: string;
  originAirport?: string;
  originAirportCode?: string;
  destinationAirport?: string;
  destinationAirportCode?: string;
  originIata: string;
  destinationIata: string;
  departureDate: string;
  arrivalDate?: string;
  returnDate?: string;
  tripDirection?: TripDirection;
  airline: string;
  flightNumber?: string;
  departureTime: string;
  arrivalTime: string;
  durationMinutes: number;
  stops: number;
  layoverNote?: string;
  totalPrice: number;
  currency: CurrencyCode;
  passengersCount: number;
  baggageAllowance: string;
  provider: string;
  bookingUrl?: string;
  isFlightSpecificUrl: boolean;
  accuracyStatus: PriceAccuracyStatus;
  lastCheckedAt: string;
  notes?: string;
  isFavorite?: boolean;
  isReferenceSample?: boolean;
}

export interface ProviderSearchLink {
  id: string;
  name: string;
  tagline: string;
  url: string;
  supportsDirectParams: boolean;
  passedSummary: string;
  automationPolicy: 'prohibited' | 'restricted' | 'direct';
}

export interface FxRatesState {
  base: CurrencyCode;
  rates: Record<string, number>;
  lastUpdatedAt: string | null;
  source: string;
  available: boolean;
  error?: string;
}

export interface SavedSearchRecord {
  id: string;
  createdAt: string;
  query: SearchQuery;
  label: string;
}

export interface SavedComparisonRecord {
  id: string;
  title: string;
  createdAt: string;
  routeLabel: string;
  flights: FlightOffer[];
}

export type SortOption =
  | 'best_value'
  | 'cheapest_total'
  | 'cheapest_per_pax'
  | 'fastest'
  | 'earliest_departure';

export type TravellerProfile =
  | 'balanced'
  | 'budget'
  | 'comfort'
  | 'time_saving'
  | 'baggage';

export type RecommendationCategoryId =
  | 'best_overall'
  | 'cheapest'
  | 'fastest'
  | 'best_direct'
  | 'best_baggage'
  | 'best_comfort'
  | 'best_budget';

export type ScoreCriterionKey =
  | 'price'
  | 'duration'
  | 'stops'
  | 'baggage'
  | 'layover';

export interface ScoreCriterionBreakdown {
  key: ScoreCriterionKey;
  label: string;
  available: boolean;
  rawScore: number | null;
  baseWeight: number;
  effectiveWeight: number;
  weightedPoints: number;
  detail: string;
}

export interface FlightScoreBreakdown {
  overallScore: number | null;
  insufficientData: boolean;
  insufficientReason?: string;
  availableCriteriaCount: number;
  totalCriteriaCount: number;
  missingCriteria: string[];
  criteria: ScoreCriterionBreakdown[];
  summaryReasons: string[];
  tradeOffs: string[];
}

export interface CategoryQualification {
  category: RecommendationCategoryId;
  label: string;
  reason: string;
}

export type CategoryFilter =
  | 'all'
  | 'best_overall'
  | 'best_value'
  | 'cheapest'
  | 'fastest'
  | 'best_direct'
  | 'best_baggage'
  | 'best_comfort'
  | 'best_budget'
  | 'direct'
  | 'recommended'
  | 'favorites';

export interface FlightFilters {
  category: CategoryFilter;
  maxStops: 'any' | '0' | '1' | '2';
  maxPrice: number | null;
  airlineQuery: string;
  accuracyFilter: 'all' | PriceAccuracyStatus;
}

