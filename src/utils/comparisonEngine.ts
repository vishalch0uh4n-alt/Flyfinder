import {
  CategoryQualification,
  CurrencyCode,
  FlightFilters,
  FlightOffer,
  FlightScoreBreakdown,
  FxRatesState,
  PriceAccuracyStatus,
  RecommendationCategoryId,
  ScoreCriterionBreakdown,
  ScoreCriterionKey,
  SortOption,
  TravellerProfile,
  TripDirection,
} from '../types/flight';

export const CURRENCY_SYMBOLS: Record<CurrencyCode, string> = {
  INR: '₹',
  USD: '$',
  EUR: '€',
  GBP: '£',
  AED: 'AED ',
  SGD: 'S$',
};

export const ACCURACY_LABELS: Record<
  PriceAccuracyStatus,
  { label: string; description: string; toneClass: string }
> = {
  live: {
    label: 'Live price',
    description: 'Retrieved from an authorized live source and timestamped.',
    toneClass: 'text-emerald-700',
  },
  manual: {
    label: 'Manually entered',
    description: 'Supplied by the user from a booking provider.',
    toneClass: 'text-sky-700',
  },
  estimated: {
    label: 'Estimated',
    description: 'Illustrative or estimated value — confirm on booking provider.',
    toneClass: 'text-amber-700',
  },
  unverified: {
    label: 'Unverified',
    description: 'Not independently confirmed — verify on booking provider.',
    toneClass: 'text-slate-600',
  },
};

export interface TravellerProfileConfig {
  id: TravellerProfile;
  label: string;
  shortLabel: string;
  description: string;
  impactSummary: string;
  weights: Record<ScoreCriterionKey, number>;
}

export const TRAVELLER_PROFILES: Record<TravellerProfile, TravellerProfileConfig> = {
  balanced: {
    id: 'balanced',
    label: 'Balanced Traveller',
    shortLabel: 'Balanced',
    description: 'Default balanced mix across fare cost, travel duration, stops, baggage, and layover comfort.',
    impactSummary: '34% Price · 24% Duration · 18% Stops · 12% Baggage · 12% Layover',
    weights: {
      price: 0.34,
      duration: 0.24,
      stops: 0.18,
      baggage: 0.12,
      layover: 0.12,
    },
  },
  budget: {
    id: 'budget',
    label: 'Budget Traveller',
    shortLabel: 'Budget',
    description: 'Prioritizes lowest comparable total ticket price while still penalizing excessive multi-stop delays.',
    impactSummary: '52% Price · 16% Duration · 14% Stops · 10% Baggage · 8% Layover',
    weights: {
      price: 0.52,
      duration: 0.16,
      stops: 0.14,
      baggage: 0.10,
      layover: 0.08,
    },
  },
  comfort: {
    id: 'comfort',
    label: 'Comfort Traveller',
    shortLabel: 'Comfort',
    description: 'Prioritizes non-stop journeys, comfortable layover windows, and lower travel fatigue over lowest fare.',
    impactSummary: '16% Price · 22% Duration · 28% Stops · 12% Baggage · 22% Layover',
    weights: {
      price: 0.16,
      duration: 0.22,
      stops: 0.28,
      baggage: 0.12,
      layover: 0.22,
    },
  },
  time_saving: {
    id: 'time_saving',
    label: 'Time-Saving Traveller',
    shortLabel: 'Time-Saving',
    description: 'Heavily weights shortest total travel time and direct routing to minimize hours in transit.',
    impactSummary: '18% Price · 44% Duration · 22% Stops · 6% Baggage · 10% Layover',
    weights: {
      price: 0.18,
      duration: 0.44,
      stops: 0.22,
      baggage: 0.06,
      layover: 0.10,
    },
  },
  baggage: {
    id: 'baggage',
    label: 'Baggage-Focused Traveller',
    shortLabel: 'Baggage-Focused',
    description: 'Prioritizes generous checked and cabin baggage allowances alongside competitive pricing.',
    impactSummary: '24% Price · 16% Duration · 14% Stops · 36% Baggage · 10% Layover',
    weights: {
      price: 0.24,
      duration: 0.16,
      stops: 0.14,
      baggage: 0.36,
      layover: 0.10,
    },
  },
};

export const RECOMMENDATION_CATEGORY_META: Record<
  RecommendationCategoryId,
  { label: string; shortLabel: string; description: string }
> = {
  best_overall: {
    label: 'Best Overall',
    shortLabel: 'Best Overall',
    description: 'Highest profile-weighted score across available comparable criteria.',
  },
  cheapest: {
    label: 'Cheapest',
    shortLabel: 'Cheapest',
    description: 'Lowest comparable total ticket fare among logged offers.',
  },
  fastest: {
    label: 'Fastest',
    shortLabel: 'Fastest',
    description: 'Shortest total journey duration.',
  },
  best_direct: {
    label: 'Best Direct',
    shortLabel: 'Best Direct',
    description: 'Highest-scoring non-stop flight.',
  },
  best_baggage: {
    label: 'Best Baggage Value',
    shortLabel: 'Best Baggage',
    description: 'Strongest verified baggage allowance relative to ticket price.',
  },
  best_comfort: {
    label: 'Best Comfort',
    shortLabel: 'Best Comfort',
    description: 'Prioritizes non-stop routes, comfortable layovers, and reasonable travel time.',
  },
  best_budget: {
    label: 'Best Budget',
    shortLabel: 'Best Budget',
    description: 'Balances affordable pricing with reasonable journey duration and stops.',
  },
};

export function formatMoney(amount: number, currency: CurrencyCode): string {
  const symbol = CURRENCY_SYMBOLS[currency] || `${currency} `;
  const formatted = new Intl.NumberFormat('en-US', {
    maximumFractionDigits: currency === 'INR' ? 0 : 2,
    minimumFractionDigits: 0,
  }).format(amount);
  return `${symbol}${formatted}`;
}

/**
 * Converts a price using FX rates ONLY when FX rates are available and valid.
 * Returns null if conversion cannot be verified, so the app never fabricates rates.
 */
export function convertPrice(
  amount: number,
  fromCurrency: CurrencyCode,
  toCurrency: CurrencyCode,
  fxRates: FxRatesState | null
): number | null {
  if (fromCurrency === toCurrency) return amount;
  if (!fxRates || !fxRates.available) return null;

  const fromRate = fromCurrency === fxRates.base ? 1 : fxRates.rates[fromCurrency];
  const toRate = toCurrency === fxRates.base ? 1 : fxRates.rates[toCurrency];
  if (!fromRate || !toRate || fromRate <= 0 || toRate <= 0) return null;

  return (amount / fromRate) * toRate;
}

export function getComparablePrice(
  flight: FlightOffer,
  targetCurrency: CurrencyCode,
  fxRates: FxRatesState | null
): { amount: number; currency: CurrencyCode; isConverted: boolean } {
  const converted = convertPrice(flight.totalPrice, flight.currency, targetCurrency, fxRates);
  if (converted !== null) {
    return {
      amount: converted,
      currency: targetCurrency,
      isConverted: flight.currency !== targetCurrency,
    };
  }
  return {
    amount: flight.totalPrice,
    currency: flight.currency,
    isConverted: false,
  };
}

export function getPricePerPassenger(flight: FlightOffer): number {
  const pax = Math.max(1, flight.passengersCount || 1);
  return flight.totalPrice / pax;
}

/**
 * Checks whether all flights in a list share a single comparable currency
 * (either natively identical or convertible via available FX rates).
 */
export function areAllCurrenciesComparable(
  flights: FlightOffer[],
  targetCurrency: CurrencyCode,
  fxRates: FxRatesState | null
): boolean {
  if (flights.length <= 1) return true;
  const resolvedCurrencies = new Set(
    flights.map((f) => getComparablePrice(f, targetCurrency, fxRates).currency)
  );
  return resolvedCurrencies.size <= 1;
}

export interface ParsedBaggageInfo {
  specified: boolean;
  checkedKg: number;
  cabinKg: number;
  checkedIncludedOnly: boolean;
  noCheckedBag: boolean;
  rawScore: number | null;
  detail: string;
}

export function parseBaggageAllowance(text: string | undefined): ParsedBaggageInfo {
  const cleaned = (text || '').trim();
  if (!cleaned || /^(not specified|unknown|n\/a|none specified|-+|—)$/i.test(cleaned)) {
    return {
      specified: false,
      checkedKg: 0,
      cabinKg: 0,
      checkedIncludedOnly: false,
      noCheckedBag: false,
      rawScore: null,
      detail: 'Missing baggage allowance — excluded from weighted score',
    };
  }

  const lower = cleaned.toLowerCase();

  // Extract cabin kg first if explicitly tagged
  const cabinMatch = lower.match(/(\d+)\s*kg\s*(?:cabin|hand|carry[-\s]?on)/i);
  const cabinKg = cabinMatch ? Number(cabinMatch[1]) : 0;

  // Detect explicit "no check-in" / "cabin only"
  if (
    /\bno\s*check[-\s]?in\b/i.test(lower) ||
    /\b0\s*kg\s*check[-\s]?in\b/i.test(lower) ||
    /\bcabin\s*(?:bag|baggage)?\s*only\b/i.test(lower) ||
    /\bhand\s*(?:bag|baggage)?\s*only\b/i.test(lower)
  ) {
    return {
      specified: true,
      checkedKg: 0,
      cabinKg: cabinKg || 7,
      checkedIncludedOnly: false,
      noCheckedBag: true,
      rawScore: 25,
      detail: `Cabin baggage only (${cabinKg || 7}kg cabin, no checked bag)`,
    };
  }

  // Multi-piece checked allowance like "2 x 23kg"
  const multiPiece = lower.match(/(\d+)\s*[x×]\s*(\d+)\s*kg(?:\s*(?:check[-\s]?in|checked|hold|luggage|baggage))?/i);
  if (multiPiece) {
    const totalKg = Number(multiPiece[1]) * Number(multiPiece[2]);
    const bonus = cabinKg > 0 ? 5 : 0;
    const rawScore = Math.min(100, (totalKg >= 30 ? 95 : totalKg >= 23 ? 82 : 70) + bonus);
    return {
      specified: true,
      checkedKg: totalKg,
      cabinKg,
      checkedIncludedOnly: false,
      noCheckedBag: false,
      rawScore,
      detail: `${totalKg}kg checked allowance${cabinKg > 0 ? ` + ${cabinKg}kg cabin` : ''}`,
    };
  }

  // Explicit checked kg (avoiding cabin match)
  const strippedCabin = lower.replace(/(\d+)\s*kg\s*(?:cabin|hand|carry[-\s]?on)/gi, '');
  const checkedMatch = strippedCabin.match(/(\d+)\s*kg/i);
  if (checkedMatch) {
    const checkedKg = Number(checkedMatch[1]);
    if (checkedKg <= 0) {
      return {
        specified: true,
        checkedKg: 0,
        cabinKg: cabinKg || 7,
        checkedIncludedOnly: false,
        noCheckedBag: true,
        rawScore: 25,
        detail: `0kg check-in${cabinKg > 0 ? ` + ${cabinKg}kg cabin` : ''}`,
      };
    }
    const base =
      checkedKg >= 30
        ? 95
        : checkedKg >= 23
          ? 80
          : checkedKg >= 20
            ? 72
            : checkedKg >= 15
              ? 60
              : 45;
    const rawScore = Math.min(100, base + (cabinKg > 0 ? 5 : 0));
    return {
      specified: true,
      checkedKg,
      cabinKg,
      checkedIncludedOnly: false,
      noCheckedBag: false,
      rawScore,
      detail: `${checkedKg}kg check-in${cabinKg > 0 ? ` + ${cabinKg}kg cabin` : ''}`,
    };
  }

  if (/check[-\s]?in.*included|baggage included|checked.*included/i.test(lower)) {
    return {
      specified: true,
      checkedKg: 20,
      cabinKg,
      checkedIncludedOnly: true,
      noCheckedBag: false,
      rawScore: 72,
      detail: 'Checked baggage included (exact weight not stated)',
    };
  }

  if (cabinKg > 0) {
    return {
      specified: true,
      checkedKg: 0,
      cabinKg,
      checkedIncludedOnly: false,
      noCheckedBag: true,
      rawScore: 30,
      detail: `${cabinKg}kg cabin specified (no checked bag stated)`,
    };
  }

  return {
    specified: false,
    checkedKg: 0,
    cabinKg: 0,
    checkedIncludedOnly: false,
    noCheckedBag: false,
    rawScore: null,
    detail: `Unparsed baggage text ("${cleaned}") — excluded from score`,
  };
}

export interface ParsedLayoverInfo {
  available: boolean;
  layoverMinutes: number | null;
  rawScore: number | null;
  detail: string;
}

export function parseLayoverInfo(
  layoverNote: string | undefined,
  stops: number
): ParsedLayoverInfo {
  if (!Number.isFinite(stops) || stops < 0) {
    return {
      available: false,
      layoverMinutes: null,
      rawScore: null,
      detail: 'Stop count missing — layover comfort cannot be assessed',
    };
  }

  if (stops === 0) {
    return {
      available: true,
      layoverMinutes: 0,
      rawScore: 100,
      detail: 'Non-stop (no layover delay or missed-connection risk)',
    };
  }

  const note = (layoverNote || '').trim();
  const durationMatches = [...note.matchAll(/(\d+)\s*h(?:\s*(\d+)\s*m)?|(\d+)\s*m(?:in)?\b/gi)];
  let totalMinutes = 0;
  let foundDuration = false;

  for (const m of durationMatches) {
    if (m[1] !== undefined) {
      const hrs = Number(m[1]);
      const mins = m[2] ? Number(m[2]) : 0;
      totalMinutes += hrs * 60 + mins;
      foundDuration = true;
    } else if (m[3] !== undefined) {
      totalMinutes += Number(m[3]);
      foundDuration = true;
    }
  }

  if (!foundDuration || totalMinutes <= 0) {
    return {
      available: false,
      layoverMinutes: null,
      rawScore: null,
      detail: 'Layover duration not specified — excluded from weighted score',
    };
  }

  const overnight = /\bovernight\b/i.test(note);
  let score = 60;
  let ratingLabel = 'Moderate layover';

  if (overnight || totalMinutes > 420) {
    score = 22;
    ratingLabel = 'Long / overnight layover';
  } else if (totalMinutes < 60) {
    score = 40;
    ratingLabel = 'Tight connection (<1h)';
  } else if (totalMinutes < 75) {
    score = 68;
    ratingLabel = 'Short layover';
  } else if (totalMinutes <= 180) {
    score = 85;
    ratingLabel = 'Comfortable connection window';
  } else if (totalMinutes <= 270) {
    score = 62;
    ratingLabel = 'Moderate layover wait';
  } else {
    score = 42;
    ratingLabel = 'Extended layover wait';
  }

  if (stops >= 2) {
    score = Math.max(10, score - 12);
    ratingLabel = `${ratingLabel} across ${stops} stops`;
  }

  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  const formatted = h > 0 ? (m > 0 ? `${h}h ${m}m` : `${h}h`) : `${m}m`;

  return {
    available: true,
    layoverMinutes: totalMinutes,
    rawScore: score,
    detail: `${ratingLabel} (${formatted})`,
  };
}

function formatDurationCompact(mins: number): string {
  if (!Number.isFinite(mins) || mins <= 0) return 'Duration N/A';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export interface ComparisonContextInfo {
  hasMixedRoutes: boolean;
  distinctRoutes: string[];
  hasMixedDirections: boolean;
  distinctDirections: TripDirection[];
  hasMixedDates: boolean;
  distinctDates: string[];
  missingRouteCount: number;
  missingDateCount: number;
  missingMetadataFlightIds: string[];
  comparisonBlockedReason: string | null;
}

export interface ComparisonGroup {
  key: string;
  routeKey: string;
  originCode: string;
  destinationCode: string;
  direction: TripDirection;
  departureDate: string;
  label: string;
  shortLabel: string;
  flights: FlightOffer[];
  hasMultipleDates: boolean;
  distinctDates: string[];
  missingRoute: boolean;
  missingDate: boolean;
}

export function getFlightOriginCode(f: FlightOffer): string {
  return (f.originAirportCode || f.originIata || '').trim().toUpperCase();
}

export function getFlightDestinationCode(f: FlightOffer): string {
  return (f.destinationAirportCode || f.destinationIata || '').trim().toUpperCase();
}

export function getFlightRouteKey(f: FlightOffer): string {
  const orig = getFlightOriginCode(f);
  const dest = getFlightDestinationCode(f);
  if (!orig || !dest) return 'MISSING_ROUTE';
  return `${orig} → ${dest}`;
}

export function getFlightDirection(f: FlightOffer): TripDirection {
  return f.tripDirection || 'unknown';
}

export function formatTripDirectionLabel(dir: TripDirection | undefined): string {
  switch (dir) {
    case 'outbound':
      return 'Outbound';
    case 'return':
      return 'Return';
    case 'one-way':
      return 'One-way';
    default:
      return 'Direction unspecified';
  }
}

export function analyzeComparisonContext(flights: FlightOffer[]): ComparisonContextInfo {
  if (flights.length === 0) {
    return {
      hasMixedRoutes: false,
      distinctRoutes: [],
      hasMixedDirections: false,
      distinctDirections: [],
      hasMixedDates: false,
      distinctDates: [],
      missingRouteCount: 0,
      missingDateCount: 0,
      missingMetadataFlightIds: [],
      comparisonBlockedReason: null,
    };
  }

  const routeSet = new Set<string>();
  const dirSet = new Set<TripDirection>();
  const dateSet = new Set<string>();
  const missingIds: string[] = [];
  let missingRouteCount = 0;
  let missingDateCount = 0;

  flights.forEach((f) => {
    const orig = getFlightOriginCode(f);
    const dest = getFlightDestinationCode(f);
    const dep = (f.departureDate || '').trim();
    const dir = getFlightDirection(f);

    if (!orig || !dest) {
      missingRouteCount++;
      missingIds.push(f.id);
    } else {
      routeSet.add(`${orig} → ${dest}`);
    }

    if (!dep) {
      missingDateCount++;
      if (!missingIds.includes(f.id)) missingIds.push(f.id);
    } else {
      dateSet.add(dep);
    }

    if (dir !== 'unknown') {
      dirSet.add(dir);
    }
  });

  const distinctRoutes = Array.from(routeSet);
  const distinctDirections = Array.from(dirSet);
  const distinctDates = Array.from(dateSet).sort();

  const hasMixedRoutes =
    distinctRoutes.length > 1 || (distinctRoutes.length >= 1 && missingRouteCount > 0);
  // Outbound vs Return must never be mixed; neither should Return vs One-way
  const hasMixedDirections =
    distinctDirections.includes('return') &&
    (distinctDirections.includes('outbound') || distinctDirections.includes('one-way'));
  const hasMixedDates = distinctDates.length > 1;

  let comparisonBlockedReason: string | null = null;
  if (hasMixedRoutes) {
    comparisonBlockedReason = `Offers span multiple or incomplete routes (${[
      ...distinctRoutes,
      ...(missingRouteCount > 0 ? ['Missing route'] : []),
    ].join(', ')}). Select a single route comparison group to compare and rank offers.`;
  } else if (hasMixedDirections) {
    comparisonBlockedReason =
      'Outbound and return flights cannot be compared or ranked together. Select a single trip direction group.';
  }

  return {
    hasMixedRoutes,
    distinctRoutes,
    hasMixedDirections,
    distinctDirections,
    hasMixedDates,
    distinctDates,
    missingRouteCount,
    missingDateCount,
    missingMetadataFlightIds: missingIds,
    comparisonBlockedReason,
  };
}

/**
 * Groups offers into directly comparable buckets so different routes and
 * outbound/return directions are never mixed accidentally.
 * When multiple travel dates exist on the exact same route+direction, also provides
 * an explicit multi-date comparison group alongside per-date groups.
 */
export function buildComparisonGroups(flights: FlightOffer[]): ComparisonGroup[] {
  if (flights.length === 0) return [];

  // Exact (route + direction + date) buckets
  const exactMap = new Map<string, FlightOffer[]>();
  const routeDirMap = new Map<string, FlightOffer[]>();

  for (const f of flights) {
    const orig = getFlightOriginCode(f) || 'MISSING';
    const dest = getFlightDestinationCode(f) || 'MISSING';
    const dir = getFlightDirection(f);
    const dep = (f.departureDate || '').trim() || 'MISSING_DATE';

    const exactKey = `${orig}-${dest}|${dir}|${dep}`;
    const routeDirKey = `${orig}-${dest}|${dir}`;

    if (!exactMap.has(exactKey)) exactMap.set(exactKey, []);
    exactMap.get(exactKey)!.push(f);

    if (!routeDirMap.has(routeDirKey)) routeDirMap.set(routeDirKey, []);
    routeDirMap.get(routeDirKey)!.push(f);
  }

  const groups: ComparisonGroup[] = [];

  for (const [rdKey, rdFlights] of routeDirMap.entries()) {
    const first = rdFlights[0];
    const orig = getFlightOriginCode(first);
    const dest = getFlightDestinationCode(first);
    const dir = getFlightDirection(first);
    const missingRoute = !orig || !dest;
    const routeKey = missingRoute ? 'Missing route' : `${orig} → ${dest}`;
    const dirLabel = formatTripDirectionLabel(dir);
    const dates = Array.from(
      new Set(rdFlights.map((f) => (f.departureDate || '').trim() || 'MISSING_DATE'))
    ).sort();
    const realDates = dates.filter((d) => d !== 'MISSING_DATE');

    if (dates.length > 1) {
      groups.push({
        key: `${rdKey}|ALL_DATES`,
        routeKey,
        originCode: orig,
        destinationCode: dest,
        direction: dir,
        departureDate: 'ALL_DATES',
        label: `${routeKey} · ${dirLabel} · All ${dates.length} dates (${rdFlights.length} offers)`,
        shortLabel: `${routeKey} (${dirLabel}, ${dates.length} dates)`,
        flights: rdFlights,
        hasMultipleDates: realDates.length > 1,
        distinctDates: realDates,
        missingRoute,
        missingDate: dates.includes('MISSING_DATE'),
      });
    }

    for (const dateVal of dates) {
      const subset = exactMap.get(`${rdKey}|${dateVal}`) || [];
      const isMissingDate = dateVal === 'MISSING_DATE';
      groups.push({
        key: `${rdKey}|${dateVal}`,
        routeKey,
        originCode: orig,
        destinationCode: dest,
        direction: dir,
        departureDate: dateVal,
        label: `${routeKey} · ${isMissingDate ? 'Missing date' : dateVal} · ${dirLabel} (${subset.length} ${subset.length === 1 ? 'offer' : 'offers'})`,
        shortLabel: `${routeKey} · ${isMissingDate ? 'No date' : dateVal}`,
        flights: subset,
        hasMultipleDates: false,
        distinctDates: isMissingDate ? [] : [dateVal],
        missingRoute,
        missingDate: isMissingDate,
      });
    }
  }

  return groups;
}

export interface FlightCategorization {
  profile: TravellerProfile;
  cheapestId: string | null;
  fastestId: string | null;
  bestValueId: string | null;
  bestOverallId: string | null;
  bestDirectId: string | null;
  bestBaggageValueId: string | null;
  bestComfortId: string | null;
  bestBudgetId: string | null;
  directIds: Set<string>;
  recommendedIds: Set<string>;
  scoresById: Record<string, number>;
  scoreBreakdownsById: Record<string, FlightScoreBreakdown>;
  qualificationsById: Record<string, CategoryQualification[]>;
  categoryWinners: Record<RecommendationCategoryId, string | null>;
  categoryEmptyReasons: Record<RecommendationCategoryId, string | null>;
  currencyComparisonBlocked: boolean;
  routeComparisonBlocked: boolean;
  directionComparisonBlocked: boolean;
  comparisonContext: ComparisonContextInfo;
}

/**
 * Computes transparent 0-100 weighted scoring and distinct category recommendations.
 * Never assigns positive scores to missing fields, never ranks prices across
 * unconvertible currencies, and never ranks mixed routes or mixed outbound/return legs.
 */
export function categorizeFlights(
  flights: FlightOffer[],
  targetCurrency: CurrencyCode,
  fxRates: FxRatesState | null,
  profile: TravellerProfile = 'balanced'
): FlightCategorization {
  const emptyWinners: Record<RecommendationCategoryId, string | null> = {
    best_overall: null,
    cheapest: null,
    fastest: null,
    best_direct: null,
    best_baggage: null,
    best_comfort: null,
    best_budget: null,
  };
  const emptyReasons: Record<RecommendationCategoryId, string | null> = {
    best_overall: 'Log flight offers to calculate a Best Overall winner.',
    cheapest: 'Log flight offers to identify the cheapest fare.',
    fastest: 'Log flight offers with duration to identify the fastest journey.',
    best_direct: 'No non-stop flights available.',
    best_baggage: 'No offers include verified checked baggage details.',
    best_comfort: 'Log offers with stops and duration to evaluate comfort.',
    best_budget: 'Log comparable offers to evaluate budget balance.',
  };

  const context = analyzeComparisonContext(flights);

  if (flights.length === 0) {
    return {
      profile,
      cheapestId: null,
      fastestId: null,
      bestValueId: null,
      bestOverallId: null,
      bestDirectId: null,
      bestBaggageValueId: null,
      bestComfortId: null,
      bestBudgetId: null,
      directIds: new Set(),
      recommendedIds: new Set(),
      scoresById: {},
      scoreBreakdownsById: {},
      qualificationsById: {},
      categoryWinners: emptyWinners,
      categoryEmptyReasons: emptyReasons,
      currencyComparisonBlocked: false,
      routeComparisonBlocked: false,
      directionComparisonBlocked: false,
      comparisonContext: context,
    };
  }

  // Enforce route & trip-direction comparison integrity (Phase 4)
  if (context.hasMixedRoutes || context.hasMixedDirections) {
    const blockReason =
      context.comparisonBlockedReason ||
      'Offers cannot be compared across mixed routes or directions.';
    const blockedBreakdowns: Record<string, FlightScoreBreakdown> = {};
    const emptyQuals: Record<string, CategoryQualification[]> = {};
    const directIds = new Set<string>();
    const profileConfig = TRAVELLER_PROFILES[profile] || TRAVELLER_PROFILES.balanced;

    flights.forEach((f) => {
      if (f.stops === 0) directIds.add(f.id);
      emptyQuals[f.id] = [];
      blockedBreakdowns[f.id] = {
        overallScore: null,
        insufficientData: true,
        insufficientReason: blockReason,
        availableCriteriaCount: 0,
        totalCriteriaCount: 5,
        missingCriteria: [],
        criteria: (['price', 'duration', 'stops', 'baggage', 'layover'] as ScoreCriterionKey[]).map(
          (k) => ({
            key: k,
            label: k.charAt(0).toUpperCase() + k.slice(1),
            available: false,
            rawScore: null,
            baseWeight: profileConfig.weights[k],
            effectiveWeight: 0,
            weightedPoints: 0,
            detail: blockReason,
          })
        ),
        summaryReasons: [blockReason],
        tradeOffs: [blockReason],
      };
    });

    return {
      profile,
      cheapestId: null,
      fastestId: null,
      bestValueId: null,
      bestOverallId: null,
      bestDirectId: null,
      bestBaggageValueId: null,
      bestComfortId: null,
      bestBudgetId: null,
      directIds,
      recommendedIds: new Set(),
      scoresById: {},
      scoreBreakdownsById: blockedBreakdowns,
      qualificationsById: emptyQuals,
      categoryWinners: emptyWinners,
      categoryEmptyReasons: {
        best_overall: blockReason,
        cheapest: blockReason,
        fastest: blockReason,
        best_direct: blockReason,
        best_baggage: blockReason,
        best_comfort: blockReason,
        best_budget: blockReason,
      },
      currencyComparisonBlocked: !areAllCurrenciesComparable(flights, targetCurrency, fxRates),
      routeComparisonBlocked: context.hasMixedRoutes,
      directionComparisonBlocked: context.hasMixedDirections,
      comparisonContext: context,
    };
  }

  const profileConfig = TRAVELLER_PROFILES[profile] || TRAVELLER_PROFILES.balanced;
  const weights = profileConfig.weights;
  const currencyComparable = areAllCurrenciesComparable(flights, targetCurrency, fxRates);

  const comparablePrices = flights.map((f) => getComparablePrice(f, targetCurrency, fxRates));
  const validPrices = currencyComparable
    ? comparablePrices.map((c) => c.amount).filter((p) => Number.isFinite(p) && p > 0)
    : [];
  const validDurations = flights
    .map((f) => f.durationMinutes)
    .filter((d) => Number.isFinite(d) && d > 0);

  const minPrice = validPrices.length > 0 ? Math.min(...validPrices) : 0;
  const maxPrice = validPrices.length > 0 ? Math.max(...validPrices) : 0;
  const minDur = validDurations.length > 0 ? Math.min(...validDurations) : 0;
  const maxDur = validDurations.length > 0 ? Math.max(...validDurations) : 0;

  const baggageById: Record<string, ParsedBaggageInfo> = {};
  const layoverById: Record<string, ParsedLayoverInfo> = {};
  const directIds = new Set<string>();

  flights.forEach((f) => {
    baggageById[f.id] = parseBaggageAllowance(f.baggageAllowance);
    layoverById[f.id] = parseLayoverInfo(f.layoverNote, f.stops);
    if (f.stops === 0) {
      directIds.add(f.id);
    }
  });

  // Compute initial criterion scores and normalized 0-100 overall scores
  const scoresById: Record<string, number> = {};
  const scoreBreakdownsById: Record<string, FlightScoreBreakdown> = {};

  flights.forEach((f, idx) => {
    const comp = comparablePrices[idx];
    const hasPrice = currencyComparable && Number.isFinite(comp.amount) && comp.amount > 0;
    const hasDur = Number.isFinite(f.durationMinutes) && f.durationMinutes > 0;
    const hasStops = Number.isFinite(f.stops) && f.stops >= 0;
    const bag = baggageById[f.id];
    const layover = layoverById[f.id];

    const priceSpan = Math.max(maxPrice - minPrice, minPrice * 0.2);
    const priceRaw = !hasPrice
      ? null
      : maxPrice === minPrice
        ? 100
        : Math.max(0, Math.round((1 - (comp.amount - minPrice) / priceSpan) * 100));

    const durSpan = Math.max(maxDur - minDur, minDur * 0.2);
    const durRaw = !hasDur
      ? null
      : maxDur === minDur
        ? 100
        : Math.max(0, Math.round((1 - (f.durationMinutes - minDur) / durSpan) * 100));

    const stopsRaw = !hasStops
      ? null
      : f.stops === 0
        ? 100
        : f.stops === 1
          ? 55
          : f.stops === 2
            ? 20
            : 5;

    const rawCriteria: Array<{
      key: ScoreCriterionKey;
      label: string;
      available: boolean;
      rawScore: number | null;
      detail: string;
      missingLabel: string;
    }> = [
      {
        key: 'price',
        label: 'Price Competitiveness',
        available: hasPrice,
        rawScore: priceRaw,
        detail: hasPrice
          ? comp.amount === minPrice
            ? `Lowest comparable fare (${formatMoney(comp.amount, comp.currency)})`
            : `${formatMoney(comp.amount - minPrice, comp.currency)} above lowest comparable fare`
          : currencyComparable
            ? 'Missing or invalid ticket price — excluded from score'
            : 'Excluded — mixed currencies without active FX conversion',
        missingLabel: 'Comparable price',
      },
      {
        key: 'duration',
        label: 'Travel Duration',
        available: hasDur,
        rawScore: durRaw,
        detail: hasDur
          ? f.durationMinutes === minDur
            ? `Fastest journey time (${formatDurationCompact(f.durationMinutes)})`
            : `${formatDurationCompact(f.durationMinutes)} (+${f.durationMinutes - minDur}m vs fastest)`
          : 'Missing journey duration — excluded from score',
        missingLabel: 'Journey duration',
      },
      {
        key: 'stops',
        label: 'Stops & Routing',
        available: hasStops,
        rawScore: stopsRaw,
        detail: hasStops
          ? f.stops === 0
            ? 'Non-stop route'
            : `${f.stops} ${f.stops === 1 ? 'stop' : 'stops'}`
          : 'Missing stop count — excluded from score',
        missingLabel: 'Stop count',
      },
      {
        key: 'baggage',
        label: 'Baggage Allowance',
        available: bag.specified && bag.rawScore !== null,
        rawScore: bag.rawScore,
        detail: bag.detail,
        missingLabel: 'Baggage allowance',
      },
      {
        key: 'layover',
        label: 'Layover Comfort',
        available: layover.available && layover.rawScore !== null,
        rawScore: layover.rawScore,
        detail: layover.detail,
        missingLabel: 'Layover duration',
      },
    ];

    const availableItems = rawCriteria.filter((c) => c.available && c.rawScore !== null);
    const availableWeightSum = availableItems.reduce((sum, c) => sum + weights[c.key], 0);
    const missingCriteria = rawCriteria.filter((c) => !c.available).map((c) => c.missingLabel);

    const criteria: ScoreCriterionBreakdown[] = rawCriteria.map((c) => {
      const effectiveWeight =
        c.available && availableWeightSum > 0 ? weights[c.key] / availableWeightSum : 0;
      const weightedPoints =
        c.available && c.rawScore !== null ? effectiveWeight * c.rawScore : 0;
      return {
        key: c.key,
        label: c.label,
        available: c.available,
        rawScore: c.rawScore,
        baseWeight: weights[c.key],
        effectiveWeight,
        weightedPoints: Math.round(weightedPoints * 10) / 10,
        detail: c.detail,
      };
    });

    const insufficientData =
      !currencyComparable || availableItems.length < 2 || availableWeightSum <= 0;
    const insufficientReason = !currencyComparable
      ? 'Mixed currencies without active FX conversion — cannot compute normalized price score.'
      : availableItems.length < 2
        ? 'Fewer than 2 measurable flight criteria provided — insufficient data to compute a reliable score.'
        : undefined;

    const rawTotal = criteria.reduce((sum, c) => sum + c.weightedPoints, 0);
    const overallScore = insufficientData
      ? null
      : Math.max(0, Math.min(100, Math.round(rawTotal)));

    if (overallScore !== null) {
      scoresById[f.id] = overallScore;
    }

    scoreBreakdownsById[f.id] = {
      overallScore,
      insufficientData,
      insufficientReason,
      availableCriteriaCount: availableItems.length,
      totalCriteriaCount: rawCriteria.length,
      missingCriteria,
      criteria,
      summaryReasons: [],
      tradeOffs: [],
    };
  });

  // Helper for deterministic sorting
  const priceOf = (idx: number) => comparablePrices[idx].amount;
  const idxById: Record<string, number> = {};
  flights.forEach((f, idx) => {
    idxById[f.id] = idx;
  });

  // 1. Cheapest
  let cheapestId: string | null = null;
  let cheapestReason: string | null = null;
  const cheapestCandidates = currencyComparable
    ? flights.filter((f) => {
        const p = priceOf(idxById[f.id]);
        return Number.isFinite(p) && p > 0;
      })
    : [];
  if (!currencyComparable) {
    cheapestReason = 'Mixed currencies detected without active FX rates — cheapest fare cannot be ranked.';
  } else if (cheapestCandidates.length === 0) {
    cheapestReason = 'No offers have a valid positive price.';
  } else {
    cheapestCandidates.sort((a, b) => {
      const pa = priceOf(idxById[a.id]);
      const pb = priceOf(idxById[b.id]);
      if (pa !== pb) return pa - pb;
      const sa = scoreBreakdownsById[a.id].overallScore ?? -1;
      const sb = scoreBreakdownsById[b.id].overallScore ?? -1;
      if (sa !== sb) return sb - sa;
      const da = a.durationMinutes > 0 ? a.durationMinutes : Number.MAX_SAFE_INTEGER;
      const db = b.durationMinutes > 0 ? b.durationMinutes : Number.MAX_SAFE_INTEGER;
      return da - db;
    });
    cheapestId = cheapestCandidates[0].id;
  }

  // 2. Fastest (currency-independent)
  let fastestId: string | null = null;
  let fastestReason: string | null = null;
  const fastestCandidates = flights.filter(
    (f) => Number.isFinite(f.durationMinutes) && f.durationMinutes > 0
  );
  if (fastestCandidates.length === 0) {
    fastestReason = 'No offers specify a valid journey duration.';
  } else {
    fastestCandidates.sort((a, b) => {
      if (a.durationMinutes !== b.durationMinutes) {
        return a.durationMinutes - b.durationMinutes;
      }
      const sa = a.stops >= 0 ? a.stops : 99;
      const sb = b.stops >= 0 ? b.stops : 99;
      if (sa !== sb) return sa - sb;
      if (currencyComparable) {
        const pa = priceOf(idxById[a.id]);
        const pb = priceOf(idxById[b.id]);
        if (pa !== pb) return pa - pb;
      }
      return (
        (scoreBreakdownsById[b.id].overallScore ?? -1) -
        (scoreBreakdownsById[a.id].overallScore ?? -1)
      );
    });
    fastestId = fastestCandidates[0].id;
  }

  // 3. Best Overall (profile-weighted)
  let bestOverallId: string | null = null;
  let bestOverallReason: string | null = null;
  const overallScored = flights.filter(
    (f) => scoreBreakdownsById[f.id].overallScore !== null
  );
  if (!currencyComparable) {
    bestOverallReason = 'Mixed currencies detected without active FX rates — Best Overall score requires normalized pricing.';
  } else if (overallScored.length === 0) {
    bestOverallReason = 'Insufficient flight details to score Best Overall.';
  } else {
    // Prefer offers that include core comparable metrics (price + duration + stops) if any exist
    const completeCore = overallScored.filter(
      (f) =>
        Number.isFinite(f.durationMinutes) &&
        f.durationMinutes > 0 &&
        Number.isFinite(f.stops) &&
        f.stops >= 0
    );
    const pool = completeCore.length > 0 ? completeCore : overallScored;
    pool.sort((a, b) => {
      const sa = scoreBreakdownsById[a.id].overallScore!;
      const sb = scoreBreakdownsById[b.id].overallScore!;
      if (sa !== sb) return sb - sa;
      const ca = scoreBreakdownsById[a.id].availableCriteriaCount;
      const cb = scoreBreakdownsById[b.id].availableCriteriaCount;
      if (ca !== cb) return cb - ca;
      const pa = priceOf(idxById[a.id]);
      const pb = priceOf(idxById[b.id]);
      if (pa !== pb) return pa - pb;
      const da = a.durationMinutes > 0 ? a.durationMinutes : Number.MAX_SAFE_INTEGER;
      const db = b.durationMinutes > 0 ? b.durationMinutes : Number.MAX_SAFE_INTEGER;
      return da - db;
    });
    bestOverallId = pool[0].id;
  }

  // 4. Best Direct
  let bestDirectId: string | null = null;
  let bestDirectReason: string | null = null;
  const directFlights = flights.filter((f) => f.stops === 0);
  if (directFlights.length === 0) {
    bestDirectReason = 'No non-stop flights available in your logged offers.';
  } else if (!areAllCurrenciesComparable(directFlights, targetCurrency, fxRates)) {
    bestDirectReason = 'Non-stop flights use different currencies without active FX conversion.';
  } else {
    const scoredDirect = [...directFlights].sort((a, b) => {
      const sa = scoreBreakdownsById[a.id].overallScore ?? -1;
      const sb = scoreBreakdownsById[b.id].overallScore ?? -1;
      if (sa !== sb) return sb - sa;
      const da = a.durationMinutes > 0 ? a.durationMinutes : Number.MAX_SAFE_INTEGER;
      const db = b.durationMinutes > 0 ? b.durationMinutes : Number.MAX_SAFE_INTEGER;
      if (da !== db) return da - db;
      return priceOf(idxById[a.id]) - priceOf(idxById[b.id]);
    });
    bestDirectId = scoredDirect[0].id;
  }

  // 5. Best Baggage Value
  let bestBaggageValueId: string | null = null;
  let bestBaggageReason: string | null = null;
  if (!currencyComparable) {
    bestBaggageReason = 'FX conversion required to compare baggage value against ticket cost.';
  } else {
    const bagCandidates = flights.filter((f) => {
      const bag = baggageById[f.id];
      const p = priceOf(idxById[f.id]);
      return bag.specified && bag.checkedKg > 0 && Number.isFinite(p) && p > 0;
    });
    if (bagCandidates.length === 0) {
      bestBaggageReason = 'No offers include verified checked baggage allowance.';
    } else {
      const ratios = bagCandidates.map((f) => {
        const bag = baggageById[f.id];
        const p = priceOf(idxById[f.id]);
        return (bag.checkedKg + bag.cabinKg * 0.25) / p;
      });
      const maxRatio = Math.max(...ratios);
      const minRatio = Math.min(...ratios);
      const bagValScore = (f: FlightOffer) => {
        const bag = baggageById[f.id];
        const p = priceOf(idxById[f.id]);
        const ratio = (bag.checkedKg + bag.cabinKg * 0.25) / p;
        const normRatio =
          maxRatio === minRatio ? 100 : ((ratio - minRatio) / (maxRatio - minRatio)) * 100;
        return (bag.rawScore ?? 0) * 0.45 + normRatio * 0.55;
      };
      bagCandidates.sort((a, b) => {
        const diff = bagValScore(b) - bagValScore(a);
        if (Math.abs(diff) > 0.01) return diff;
        return priceOf(idxById[a.id]) - priceOf(idxById[b.id]);
      });
      bestBaggageValueId = bagCandidates[0].id;
    }
  }

  // 6. Best Comfort (currency-independent: direct routes, comfortable layovers, reasonable duration)
  let bestComfortId: string | null = null;
  let bestComfortReason: string | null = null;
  const comfortCandidates = flights.filter(
    (f) => Number.isFinite(f.stops) && f.stops >= 0 && Number.isFinite(f.durationMinutes) && f.durationMinutes > 0
  );
  if (comfortCandidates.length === 0) {
    bestComfortReason = 'Offers require both stop count and duration to evaluate comfort.';
  } else {
    const comfortScoreOf = (f: FlightOffer): number => {
      const bd = scoreBreakdownsById[f.id];
      const stopsCrit = bd.criteria.find((c) => c.key === 'stops')?.rawScore ?? 0;
      const durCrit = bd.criteria.find((c) => c.key === 'duration')?.rawScore ?? 0;
      const layoverCrit = bd.criteria.find((c) => c.key === 'layover');
      if (layoverCrit?.available && layoverCrit.rawScore !== null) {
        return stopsCrit * 0.42 + layoverCrit.rawScore * 0.30 + durCrit * 0.28;
      }
      // Connecting flight missing layover info gets penalized so known non-stops/layovers win
      const penalty = f.stops > 0 ? 12 : 0;
      return stopsCrit * 0.55 + durCrit * 0.45 - penalty;
    };
    comfortCandidates.sort((a, b) => {
      const diff = comfortScoreOf(b) - comfortScoreOf(a);
      if (Math.abs(diff) > 0.01) return diff;
      if (a.stops !== b.stops) return a.stops - b.stops;
      return a.durationMinutes - b.durationMinutes;
    });
    bestComfortId = comfortCandidates[0].id;
  }

  // 7. Best Budget (balances affordability with reasonable travel time and stops)
  let bestBudgetId: string | null = null;
  let bestBudgetReason: string | null = null;
  if (!currencyComparable) {
    bestBudgetReason = 'FX conversion required to compare budget options across currencies.';
  } else {
    const budgetCandidates = flights.filter((f) => {
      const p = priceOf(idxById[f.id]);
      const hasDurOrStops =
        (Number.isFinite(f.durationMinutes) && f.durationMinutes > 0) ||
        (Number.isFinite(f.stops) && f.stops >= 0);
      return Number.isFinite(p) && p > 0 && hasDurOrStops && (minPrice <= 0 || p <= minPrice * 1.55);
    });
    if (budgetCandidates.length === 0) {
      bestBudgetReason = 'No offers have comparable price and itinerary details for budget balance.';
    } else {
      const budgetScoreOf = (f: FlightOffer): number => {
        const bd = scoreBreakdownsById[f.id];
        const priceCrit = bd.criteria.find((c) => c.key === 'price')?.rawScore ?? 0;
        const durCrit = bd.criteria.find((c) => c.key === 'duration');
        const stopsCrit = bd.criteria.find((c) => c.key === 'stops');
        let availWeight = 0.58;
        let total = priceCrit * 0.58;
        if (durCrit?.available && durCrit.rawScore !== null) {
          availWeight += 0.22;
          total += durCrit.rawScore * 0.22;
        }
        if (stopsCrit?.available && stopsCrit.rawScore !== null) {
          availWeight += 0.20;
          total += stopsCrit.rawScore * 0.20;
        }
        let score = total / availWeight;
        if (f.stops >= 2) score -= 12;
        if (minDur > 0 && f.durationMinutes > minDur * 1.8) score -= 8;
        return score;
      };
      budgetCandidates.sort((a, b) => {
        const diff = budgetScoreOf(b) - budgetScoreOf(a);
        if (Math.abs(diff) > 0.01) return diff;
        return priceOf(idxById[a.id]) - priceOf(idxById[b.id]);
      });
      bestBudgetId = budgetCandidates[0].id;
    }
  }

  const categoryWinners: Record<RecommendationCategoryId, string | null> = {
    best_overall: bestOverallId,
    cheapest: cheapestId,
    fastest: fastestId,
    best_direct: bestDirectId,
    best_baggage: bestBaggageValueId,
    best_comfort: bestComfortId,
    best_budget: bestBudgetId,
  };

  const categoryEmptyReasons: Record<RecommendationCategoryId, string | null> = {
    best_overall: bestOverallId ? null : bestOverallReason,
    cheapest: cheapestId ? null : cheapestReason,
    fastest: fastestId ? null : fastestReason,
    best_direct: bestDirectId ? null : bestDirectReason,
    best_baggage: bestBaggageValueId ? null : bestBaggageReason,
    best_comfort: bestComfortId ? null : bestComfortReason,
    best_budget: bestBudgetId ? null : bestBudgetReason,
  };

  // Build qualifications and explicit explanations + trade-offs per offer
  const qualificationsById: Record<string, CategoryQualification[]> = {};
  const recommendedIds = new Set<string>();

  const maxCheckedKg = Math.max(0, ...flights.map((f) => baggageById[f.id].checkedKg));
  const cheapestFlight = cheapestId ? flights.find((f) => f.id === cheapestId) : null;
  const fastestFlight = fastestId ? flights.find((f) => f.id === fastestId) : null;

  flights.forEach((f, idx) => {
    const bd = scoreBreakdownsById[f.id];
    const comp = comparablePrices[idx];
    const bag = baggageById[f.id];
    const lay = layoverById[f.id];
    const quals: CategoryQualification[] = [];

    if (f.id === bestOverallId) {
      quals.push({
        category: 'best_overall',
        label: RECOMMENDATION_CATEGORY_META.best_overall.label,
        reason: `Top ${profileConfig.label} score (${bd.overallScore}/100) across ${bd.availableCriteriaCount}/${bd.totalCriteriaCount} available criteria.`,
      });
    }
    if (f.id === cheapestId) {
      const tiedCheapestCount = cheapestCandidates.filter(
        (c) => priceOf(idxById[c.id]) === comp.amount
      ).length;
      quals.push({
        category: 'cheapest',
        label: RECOMMENDATION_CATEGORY_META.cheapest.label,
        reason:
          tiedCheapestCount > 1
            ? `Tied for lowest comparable fare at ${formatMoney(comp.amount, comp.currency)} (${tiedCheapestCount} offers at this fare).`
            : `Lowest comparable total fare at ${formatMoney(comp.amount, comp.currency)}.`,
      });
    }
    if (f.id === fastestId) {
      const tiedFastestCount = fastestCandidates.filter(
        (c) => c.durationMinutes === f.durationMinutes
      ).length;
      quals.push({
        category: 'fastest',
        label: RECOMMENDATION_CATEGORY_META.fastest.label,
        reason:
          tiedFastestCount > 1
            ? `Tied for shortest journey duration at ${formatDurationCompact(f.durationMinutes)}.`
            : `Shortest total journey time at ${formatDurationCompact(f.durationMinutes)}.`,
      });
    }
    if (f.id === bestDirectId) {
      quals.push({
        category: 'best_direct',
        label: RECOMMENDATION_CATEGORY_META.best_direct.label,
        reason:
          bd.overallScore !== null
            ? `Top-scoring non-stop itinerary (${bd.overallScore}/100) with zero connections.`
            : `Qualifying non-stop itinerary (${formatDurationCompact(f.durationMinutes)}).`,
      });
    }
    if (f.id === bestBaggageValueId) {
      quals.push({
        category: 'best_baggage',
        label: RECOMMENDATION_CATEGORY_META.best_baggage.label,
        reason: `Strongest checked baggage value (${bag.checkedKg}kg checked) relative to ${formatMoney(comp.amount, comp.currency)}.`,
      });
    }
    if (f.id === bestComfortId) {
      quals.push({
        category: 'best_comfort',
        label: RECOMMENDATION_CATEGORY_META.best_comfort.label,
        reason:
          f.stops === 0
            ? `Non-stop routing with ${formatDurationCompact(f.durationMinutes)} travel time minimizes transit fatigue.`
            : `Best comfort balance (${f.stops} stop, ${lay.detail}) with ${formatDurationCompact(f.durationMinutes)} total time.`,
      });
    }
    if (f.id === bestBudgetId) {
      quals.push({
        category: 'best_budget',
        label: RECOMMENDATION_CATEGORY_META.best_budget.label,
        reason: `Balances competitive fare (${formatMoney(comp.amount, comp.currency)}) with ${f.stops === 0 ? 'non-stop routing' : `${f.stops} stop`} and ${formatDurationCompact(f.durationMinutes)}.`,
      });
    }

    qualificationsById[f.id] = quals;
    if (quals.length > 0) {
      recommendedIds.add(f.id);
    }

    // Build concise summaryReasons (why it received its score)
    const summaryReasons: string[] = [];
    if (bd.overallScore !== null) {
      summaryReasons.push(
        `Scored ${bd.overallScore}/100 under the ${profileConfig.label} profile using ${bd.availableCriteriaCount} of ${bd.totalCriteriaCount} criteria.`
      );
    } else if (bd.insufficientReason) {
      summaryReasons.push(bd.insufficientReason);
    }
    const topAvailable = [...bd.criteria]
      .filter((c) => c.available && c.rawScore !== null)
      .sort((a, b) => b.weightedPoints - a.weightedPoints)
      .slice(0, 2);
    topAvailable.forEach((c) => {
      summaryReasons.push(`${c.label}: ${c.rawScore}/100 — ${c.detail}.`);
    });
    bd.summaryReasons = summaryReasons;

    // Build honest tradeOffs / disadvantages
    const tradeOffs: string[] = [];
    if (currencyComparable && cheapestFlight && f.id !== cheapestId && Number.isFinite(comp.amount)) {
      const cheapestAmount = priceOf(idxById[cheapestFlight.id]);
      const extra = comp.amount - cheapestAmount;
      if (extra > 0) {
        const pct = cheapestAmount > 0 ? ((extra / cheapestAmount) * 100).toFixed(0) : '0';
        tradeOffs.push(`Costs +${formatMoney(extra, comp.currency)} (+${pct}%) more than cheapest option`);
      }
    }
    if (fastestFlight && f.durationMinutes > 0 && f.id !== fastestId) {
      const extraMins = f.durationMinutes - fastestFlight.durationMinutes;
      if (extraMins >= 30) {
        tradeOffs.push(`Takes ${formatDurationCompact(extraMins)} longer than fastest flight`);
      }
    }
    if (f.stops > 0) {
      tradeOffs.push(
        lay.layoverMinutes
          ? `${f.stops} ${f.stops === 1 ? 'stop' : 'stops'} (${lay.detail})`
          : `Requires ${f.stops} ${f.stops === 1 ? 'stop' : 'stops'}`
      );
    }
    if (bag.noCheckedBag) {
      tradeOffs.push('No checked baggage included (cabin bag only)');
    } else if (bag.specified && maxCheckedKg > bag.checkedKg && maxCheckedKg - bag.checkedKg >= 7) {
      tradeOffs.push(`${bag.checkedKg}kg checked bag is less than the ${maxCheckedKg}kg best-baggage option`);
    }
    if (bd.missingCriteria.length > 0) {
      tradeOffs.push(`Missing data excluded from score: ${bd.missingCriteria.join(', ')}`);
    }
    if (f.accuracyStatus === 'estimated' || f.accuracyStatus === 'unverified') {
      tradeOffs.push(`${ACCURACY_LABELS[f.accuracyStatus].label} — not a live bookable quote`);
    }
    if (!currencyComparable) {
      tradeOffs.push('Price ranking unavailable across mismatched currencies without active FX rates');
    }
    bd.tradeOffs = tradeOffs;
  });

  return {
    profile,
    cheapestId,
    fastestId,
    bestValueId: bestOverallId,
    bestOverallId,
    bestDirectId,
    bestBaggageValueId,
    bestComfortId,
    bestBudgetId,
    directIds,
    recommendedIds,
    scoresById,
    scoreBreakdownsById,
    qualificationsById,
    categoryWinners,
    categoryEmptyReasons,
    currencyComparisonBlocked: !currencyComparable,
    routeComparisonBlocked: false,
    directionComparisonBlocked: false,
    comparisonContext: context,
  };
}

/**
 * Selects flights for the Side-by-Side Comparison Matrix.
 * When no custom flights are selected, guarantees inclusion of Cheapest overall,
 * Best overall, Fastest, and Best direct without duplicates.
 */
export function selectComparisonMatrixFlights(
  flights: FlightOffer[],
  selectedIds: string[],
  categories: FlightCategorization
): FlightOffer[] {
  if (flights.length === 0) return [];

  if (selectedIds.length > 0) {
    const manualSelection = flights.filter((f) => selectedIds.includes(f.id));
    if (manualSelection.length > 0) return manualSelection;
  }

  const orderedIds: string[] = [];
  const pushUnique = (id: string | null | undefined) => {
    if (id && !orderedIds.includes(id)) {
      orderedIds.push(id);
    }
  };

  pushUnique(categories.cheapestId);
  pushUnique(categories.bestOverallId);
  pushUnique(categories.fastestId);
  pushUnique(categories.bestDirectId);

  // Fill up to 2 rows minimum if categories collapsed or FX was blocked
  for (const f of flights) {
    if (orderedIds.length >= 4) break;
    if (orderedIds.length >= 2 && orderedIds.length >= Math.min(4, flights.length)) break;
    pushUnique(f.id);
  }

  const byId = new Map(flights.map((f) => [f.id, f]));
  return orderedIds.map((id) => byId.get(id)).filter((f): f is FlightOffer => Boolean(f));
}

function parseTimeToMinutes(timeStr: string): number {
  const match = (timeStr || '').match(/^(\d{1,2}):(\d{2})/);
  if (!match) return Number.MAX_SAFE_INTEGER;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function filterAndSortFlights(
  flights: FlightOffer[],
  filters: FlightFilters,
  sortBy: SortOption,
  targetCurrency: CurrencyCode,
  fxRates: FxRatesState | null,
  profile: TravellerProfile = 'balanced'
): FlightOffer[] {
  const categories = categorizeFlights(flights, targetCurrency, fxRates, profile);

  const filtered = flights.filter((f) => {
    if ((filters.category === 'best_overall' || filters.category === 'best_value') && f.id !== categories.bestOverallId) {
      return false;
    }
    if (filters.category === 'cheapest' && f.id !== categories.cheapestId) return false;
    if (filters.category === 'fastest' && f.id !== categories.fastestId) return false;
    if (filters.category === 'best_direct' && f.id !== categories.bestDirectId) return false;
    if (filters.category === 'best_baggage' && f.id !== categories.bestBaggageValueId) return false;
    if (filters.category === 'best_comfort' && f.id !== categories.bestComfortId) return false;
    if (filters.category === 'best_budget' && f.id !== categories.bestBudgetId) return false;
    if (filters.category === 'direct' && f.stops !== 0) return false;
    if (filters.category === 'recommended' && !categories.recommendedIds.has(f.id)) return false;
    if (filters.category === 'favorites' && !f.isFavorite) return false;

    if (filters.maxStops !== 'any') {
      const limit = Number(filters.maxStops);
      if (f.stops < 0) return false;
      if (limit < 2 && f.stops > limit) {
        return false;
      }
    }

    if (filters.maxPrice !== null && filters.maxPrice > 0) {
      const comparable = getComparablePrice(f, targetCurrency, fxRates);
      if (comparable.currency === targetCurrency && comparable.amount > filters.maxPrice) {
        return false;
      }
    }

    if (filters.airlineQuery.trim()) {
      const q = filters.airlineQuery.trim().toLowerCase();
      const hay = `${f.airline} ${f.flightNumber || ''} ${f.provider}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }

    if (filters.accuracyFilter !== 'all' && f.accuracyStatus !== filters.accuracyFilter) {
      return false;
    }

    return true;
  });

  return [...filtered].sort((a, b) => {
    switch (sortBy) {
      case 'cheapest_total': {
        const ca = getComparablePrice(a, targetCurrency, fxRates);
        const cb = getComparablePrice(b, targetCurrency, fxRates);
        if (ca.currency !== cb.currency) {
          if (ca.currency === targetCurrency) return -1;
          if (cb.currency === targetCurrency) return 1;
          return ca.currency.localeCompare(cb.currency);
        }
        return ca.amount - cb.amount;
      }
      case 'cheapest_per_pax': {
        const ca = getComparablePrice(a, targetCurrency, fxRates);
        const cb = getComparablePrice(b, targetCurrency, fxRates);
        if (ca.currency !== cb.currency) {
          if (ca.currency === targetCurrency) return -1;
          if (cb.currency === targetCurrency) return 1;
          return ca.currency.localeCompare(cb.currency);
        }
        const pa = ca.amount / Math.max(1, a.passengersCount);
        const pb = cb.amount / Math.max(1, b.passengersCount);
        return pa - pb;
      }
      case 'fastest': {
        const da = a.durationMinutes > 0 ? a.durationMinutes : Number.MAX_SAFE_INTEGER;
        const db = b.durationMinutes > 0 ? b.durationMinutes : Number.MAX_SAFE_INTEGER;
        return da - db;
      }
      case 'earliest_departure':
        return parseTimeToMinutes(a.departureTime) - parseTimeToMinutes(b.departureTime);
      case 'best_value':
      default: {
        const sa = categories.scoreBreakdownsById[a.id]?.overallScore ?? -1;
        const sb = categories.scoreBreakdownsById[b.id]?.overallScore ?? -1;
        return sb - sa;
      }
    }
  });
}

export function calculatePriceDifference(
  flight: FlightOffer,
  baseline: FlightOffer,
  targetCurrency: CurrencyCode,
  fxRates: FxRatesState | null
): { diffAmount: number; diffPercent: number; currency: CurrencyCode; comparable: boolean } {
  const fComp = getComparablePrice(flight, targetCurrency, fxRates);
  const bComp = getComparablePrice(baseline, targetCurrency, fxRates);

  if (fComp.currency !== bComp.currency) {
    return {
      diffAmount: 0,
      diffPercent: 0,
      currency: fComp.currency,
      comparable: false,
    };
  }

  const diffAmount = fComp.amount - bComp.amount;
  const diffPercent = bComp.amount > 0 ? (diffAmount / bComp.amount) * 100 : 0;
  return {
    diffAmount,
    diffPercent,
    currency: fComp.currency,
    comparable: true,
  };
}

function escapeCsvCell(value: string | number | boolean | undefined): string {
  const raw = String(value ?? '');
  const safe = /^\s*[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export interface CsvExportOptions {
  displayCurrency?: CurrencyCode;
  fxRates?: FxRatesState | null;
  travellerProfile?: TravellerProfile;
  categories?: FlightCategorization;
}

export function buildExportFilename(prefix: string, date: Date = new Date()): string {
  const datePart = date.toISOString().slice(0, 10);
  const safePrefix = prefix.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '');
  return `flyfinder-${safePrefix}-${datePart}.csv`;
}

export function downloadCsvFile(filename: string, csvContent: string): void {
  const blob = new Blob([`\uFEFF${csvContent}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function buildComparisonCsv(
  flights: FlightOffer[],
  options: CsvExportOptions = {}
): string {
  const displayCurrency: CurrencyCode = options.displayCurrency || 'INR';
  const fxRates = options.fxRates ?? null;
  const profile: TravellerProfile = options.travellerProfile || 'balanced';
  const profileLabel = (TRAVELLER_PROFILES[profile] || TRAVELLER_PROFILES.balanced).label;

  // Resolve per-flight scores & category matches without cross-route mixing
  const scoreMap = new Map<string, number | null>();
  const qualsMap = new Map<string, CategoryQualification[]>();

  if (options.categories) {
    flights.forEach((f) => {
      scoreMap.set(f.id, options.categories!.scoreBreakdownsById[f.id]?.overallScore ?? null);
      qualsMap.set(f.id, options.categories!.qualificationsById[f.id] || []);
    });
  } else if (flights.length > 0) {
    const byRouteDir = new Map<string, FlightOffer[]>();
    flights.forEach((f) => {
      const key = `${getFlightOriginCode(f) || 'MISSING'}-${getFlightDestinationCode(f) || 'MISSING'}|${getFlightDirection(f)}`;
      if (!byRouteDir.has(key)) byRouteDir.set(key, []);
      byRouteDir.get(key)!.push(f);
    });
    for (const bucket of byRouteDir.values()) {
      const cats = categorizeFlights(bucket, displayCurrency, fxRates, profile);
      bucket.forEach((f) => {
        scoreMap.set(f.id, cats.scoreBreakdownsById[f.id]?.overallScore ?? null);
        qualsMap.set(f.id, cats.qualificationsById[f.id] || []);
      });
    }
  }

  const headers = [
    'Airline',
    'Flight Number',
    'Origin',
    'Destination',
    'Departure Date',
    'Arrival Date',
    'Trip Direction',
    'Departure Time',
    'Arrival Time',
    'Duration',
    'Stops',
    'Total Price',
    'Currency',
    'Display Currency',
    'Baggage Allowance',
    'Booking Provider',
    'Price Source',
    'Booking URL',
    'Recommendation Score',
    'Recommendation Categories',
    'Traveller Profile',
    'Last Updated',
  ];

  const rows = flights.map((f) => {
    const origCode = getFlightOriginCode(f);
    const destCode = getFlightDestinationCode(f);
    const originDisplay = f.originAirport || origCode || 'Missing';
    const destDisplay = f.destinationAirport || destCode || 'Missing';
    const comp = getComparablePrice(f, displayCurrency, fxRates);
    const displayPriceText =
      f.currency === displayCurrency
        ? `${f.totalPrice} ${displayCurrency}`
        : comp.isConverted
          ? `${Math.round(comp.amount * 100) / 100} ${comp.currency}`
          : `${f.totalPrice} ${f.currency} (FX unavailable)`;

    const score = scoreMap.get(f.id);
    const quals = qualsMap.get(f.id) || [];

    return [
      f.airline,
      f.flightNumber || '',
      originDisplay,
      destDisplay,
      f.departureDate || 'Missing',
      f.arrivalDate || '',
      formatTripDirectionLabel(f.tripDirection),
      f.departureTime || '—',
      f.arrivalTime || '—',
      f.durationMinutes > 0 ? formatDurationCompact(f.durationMinutes) : 'Duration N/A',
      f.stops < 0
        ? 'Not specified'
        : f.stops === 0
          ? 'Non-stop'
          : `${f.stops} ${f.stops === 1 ? 'stop' : 'stops'}`,
      f.totalPrice,
      f.currency,
      displayPriceText,
      f.baggageAllowance || 'Not specified',
      f.provider,
      ACCURACY_LABELS[f.accuracyStatus].label,
      f.bookingUrl || '',
      score !== null && score !== undefined ? `${score}/100` : 'N/A',
      quals.length > 0 ? quals.map((q) => q.label).join('; ') : 'None',
      profileLabel,
      f.lastCheckedAt,
    ];
  });

  return [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
}
