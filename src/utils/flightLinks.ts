import { AIRLINES, findAirlineByName } from '../data/airports';
import { ProviderSearchLink, SearchQuery, TravelClass } from '../types/flight';

function toYYMMDD(isoDate: string): string {
  const cleaned = isoDate.replace(/-/g, '');
  return cleaned.length === 8 ? cleaned.slice(2) : cleaned;
}

function toDDMMYYYY_Slashes(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function toDDMMYYYY_Compact(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}${parts[1]}${parts[0]}`;
}

function skyscannerCabin(cls: TravelClass): string {
  switch (cls) {
    case 'premium_economy':
      return 'premiumeconomy';
    case 'business':
      return 'business';
    case 'first':
      return 'first';
    default:
      return 'economy';
  }
}

function kayakCabin(cls: TravelClass): string {
  switch (cls) {
    case 'premium_economy':
      return 'premium';
    case 'business':
      return 'business';
    case 'first':
      return 'first';
    default:
      return 'economy';
  }
}

function mmtCabin(cls: TravelClass): string {
  switch (cls) {
    case 'premium_economy':
      return 'PE';
    case 'business':
      return 'B';
    case 'first':
      return 'F';
    default:
      return 'E';
  }
}

function ixigoCabin(cls: TravelClass): string {
  switch (cls) {
    case 'premium_economy':
      return 'w';
    case 'business':
      return 'b';
    case 'first':
      return 'f';
    default:
      return 'e';
  }
}

export function buildProviderSearchLinks(query: SearchQuery): ProviderSearchLink[] {
  if (!query.origin || !query.destination || !query.departureDate) {
    return [];
  }

  const orig = query.origin.iata.toUpperCase();
  const dest = query.destination.iata.toUpperCase();
  const dep = query.departureDate;
  const isRoundTrip = query.tripType === 'round_trip' && Boolean(query.returnDate);
  const ret = isRoundTrip ? query.returnDate : '';

  const paxText = [
    `${query.adults} ${query.adults === 1 ? 'adult' : 'adults'}`,
    query.children > 0 ? `${query.children} ${query.children === 1 ? 'child' : 'children'}` : null,
    query.infants > 0 ? `${query.infants} ${query.infants === 1 ? 'infant' : 'infants'}` : null,
  ]
    .filter(Boolean)
    .join(', ');

  const cabinLabel = query.travelClass.replace('_', ' ');
  const summary = `${orig} → ${dest} · ${dep}${ret ? ` to ${ret}` : ' (One-way)'} · ${paxText} · ${cabinLabel}`;

  // 1. Google Flights (natural language query parameter officially supported by Google Travel)
  const gfQueryParts = [
    `Flights from ${orig} to ${dest}`,
    `on ${dep}`,
    ret ? `returning ${ret}` : 'one way',
    query.directOnly || query.maxStops === '0' ? 'nonstop' : '',
    cabinLabel !== 'economy' ? cabinLabel : '',
    `${query.adults} ${query.adults === 1 ? 'adult' : 'adults'}`,
    query.children > 0 ? `${query.children} ${query.children === 1 ? 'child' : 'children'}` : '',
    query.infants > 0 ? `${query.infants} ${query.infants === 1 ? 'infant' : 'infants'}` : '',
  ].filter(Boolean);
  const googleFlightsUrl = `https://www.google.com/travel/flights?q=${encodeURIComponent(gfQueryParts.join(' '))}&curr=${query.budgetCurrency}`;

  // 2. Skyscanner
  const depYYMMDD = toYYMMDD(dep);
  const retYYMMDD = ret ? `/${toYYMMDD(ret)}` : '';
  const skyscannerParams = new URLSearchParams({
    adults: String(query.adults),
    adultsv2: String(query.adults),
    cabinclass: skyscannerCabin(query.travelClass),
    children: String(query.children),
    infants: String(query.infants),
    preferdirects: query.directOnly || query.maxStops === '0' ? 'true' : 'false',
    rtn: isRoundTrip ? '1' : '0',
    currency: query.budgetCurrency,
  });
  const skyscannerUrl = `https://www.skyscanner.com/transport/flights/${orig.toLowerCase()}/${dest.toLowerCase()}/${depYYMMDD}${retYYMMDD}/?${skyscannerParams.toString()}`;

  // 3. Kayak
  const kayakSegments = [
    `${orig}-${dest}`,
    dep,
    ...(ret ? [ret] : []),
    `${query.adults}adults`,
    ...(query.children > 0 ? [`${query.children}children`] : []),
    ...(query.infants > 0 ? [`${query.infants}lapinfants`] : []),
    kayakCabin(query.travelClass),
  ];
  const kayakStopsFilter =
    query.directOnly || query.maxStops === '0'
      ? '&fs=stops=0'
      : query.maxStops === '1'
        ? '&fs=stops=~1'
        : '';
  const kayakUrl = `https://www.kayak.com/flights/${kayakSegments.join('/')}?sort=bestflight_a${kayakStopsFilter}`;

  // 4. MakeMyTrip
  const depSlash = toDDMMYYYY_Slashes(dep);
  const retSlash = ret ? toDDMMYYYY_Slashes(ret) : '';
  const itinerary = isRoundTrip
    ? `${orig}-${dest}-${depSlash}_${dest}-${orig}-${retSlash}`
    : `${orig}-${dest}-${depSlash}`;
  const intl = query.origin.country !== query.destination.country ? 'true' : 'false';
  const mmtParams = new URLSearchParams({
    itinerary,
    tripType: isRoundTrip ? 'R' : 'O',
    paxType: `A-${query.adults}_C-${query.children}_I-${query.infants}`,
    intl,
    cabinClass: mmtCabin(query.travelClass),
    lang: 'eng',
  });
  const mmtUrl = `https://www.makemytrip.com/flight/search?${mmtParams.toString()}`;

  // 5. ixigo
  const ixigoParams = new URLSearchParams({
    from: orig,
    to: dest,
    date: toDDMMYYYY_Compact(dep),
    ...(ret ? { returnDate: toDDMMYYYY_Compact(ret) } : {}),
    adults: String(query.adults),
    children: String(query.children),
    infants: String(query.infants),
    class: ixigoCabin(query.travelClass),
    source: 'Search Form',
  });
  const ixigoUrl = `https://www.ixigo.com/search/result/flight?${ixigoParams.toString()}`;

  const links: ProviderSearchLink[] = [
    {
      id: 'google_flights',
      name: 'Google Flights',
      tagline: 'Route, dates, cabin & currency search',
      url: googleFlightsUrl,
      supportsDirectParams: true,
      passedSummary: summary,
      automationPolicy: 'prohibited',
    },
    {
      id: 'skyscanner',
      name: 'Skyscanner',
      tagline: 'Multi-provider meta-search with direct filter',
      url: skyscannerUrl,
      supportsDirectParams: true,
      passedSummary: summary,
      automationPolicy: 'prohibited',
    },
    {
      id: 'kayak',
      name: 'Kayak',
      tagline: 'Cabin, stops & multi-carrier fare search',
      url: kayakUrl,
      supportsDirectParams: true,
      passedSummary: summary,
      automationPolicy: 'prohibited',
    },
    {
      id: 'makemytrip',
      name: 'MakeMyTrip',
      tagline: 'Domestic & international India-focused portal',
      url: mmtUrl,
      supportsDirectParams: true,
      passedSummary: summary,
      automationPolicy: 'prohibited',
    },
    {
      id: 'ixigo',
      name: 'ixigo',
      tagline: 'Fare calendar & Indian carrier search',
      url: ixigoUrl,
      supportsDirectParams: true,
      passedSummary: summary,
      automationPolicy: 'prohibited',
    },
  ];

  // 6. Preferred Airline Website(s) or Official Carrier Direct
  const preferred = query.preferredAirlines.length > 0 ? query.preferredAirlines : ['IndiGo', 'Air India', 'Emirates'];
  for (const airlineName of preferred.slice(0, 3)) {
    const info = findAirlineByName(airlineName) || AIRLINES[0];
    links.push({
      id: `airline_${info.code.toLowerCase()}`,
      name: `${info.name} Official`,
      tagline: 'Official airline booking website (confirm route & dates on site)',
      url: info.website,
      supportsDirectParams: false,
      passedSummary: `Official carrier site (${info.code}) · search ${orig} → ${dest} on ${dep}`,
      automationPolicy: 'direct',
    });
  }

  return links;
}

export function resolveBookingUrl(
  explicitUrl: string | undefined,
  providerName: string,
  originIata: string,
  destinationIata: string,
  departureDate: string,
  returnDate?: string
): { url: string; isFlightSpecific: boolean } {
  const trimmed = (explicitUrl || '').trim();
  if (trimmed) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return { url: parsed.toString(), isFlightSpecific: true };
      }
    } catch {
      // Fall through to safe provider route URL
    }
  }

  const normalized = providerName.trim().toLowerCase();
  const orig = originIata.toUpperCase();
  const dest = destinationIata.toUpperCase();
  const dep = departureDate || new Date().toISOString().slice(0, 10);

  if (normalized.includes('skyscanner')) {
    return {
      url: `https://www.skyscanner.com/transport/flights/${orig.toLowerCase()}/${dest.toLowerCase()}/${toYYMMDD(dep)}/${returnDate ? `${toYYMMDD(returnDate)}/` : ''}`,
      isFlightSpecific: false,
    };
  }
  if (normalized.includes('kayak')) {
    return {
      url: `https://www.kayak.com/flights/${orig}-${dest}/${dep}${returnDate ? `/${returnDate}` : ''}`,
      isFlightSpecific: false,
    };
  }
  if (normalized.includes('makemytrip')) {
    const depSlash = toDDMMYYYY_Slashes(dep);
    const itinerary = returnDate
      ? `${orig}-${dest}-${depSlash}_${dest}-${orig}-${toDDMMYYYY_Slashes(returnDate)}`
      : `${orig}-${dest}-${depSlash}`;
    return {
      url: `https://www.makemytrip.com/flight/search?itinerary=${encodeURIComponent(itinerary)}&tripType=${returnDate ? 'R' : 'O'}&paxType=A-1_C-0_I-0`,
      isFlightSpecific: false,
    };
  }
  if (normalized.includes('ixigo')) {
    return {
      url: `https://www.ixigo.com/search/result/flight?from=${orig}&to=${dest}&date=${toDDMMYYYY_Compact(dep)}${returnDate ? `&returnDate=${toDDMMYYYY_Compact(returnDate)}` : ''}&adults=1&children=0&infants=0&class=e`,
      isFlightSpecific: false,
    };
  }

  const airline = findAirlineByName(providerName);
  if (airline) {
    return { url: airline.website, isFlightSpecific: false };
  }

  return {
    url: `https://www.google.com/travel/flights?q=${encodeURIComponent(`Flights from ${orig} to ${dest} on ${dep}${returnDate ? ` returning ${returnDate}` : ''}`)}`,
    isFlightSpecific: false,
  };
}
