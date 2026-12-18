import test from 'node:test';
import assert from 'node:assert/strict';
import { AIRPORTS, searchAirports } from '../data/airports';
import { buildProviderSearchLinks, resolveBookingUrl } from './flightLinks';
import {
  computeDurationFromTimes,
  formatMinutesToDuration,
  parseCopiedFlightText,
  parseDurationToMinutes,
} from './flightParser';
import {
  buildComparisonCsv,
  buildComparisonGroups,
  buildExportFilename,
  calculatePriceDifference,
  categorizeFlights,
  filterAndSortFlights,
  selectComparisonMatrixFlights,
  TRAVELLER_PROFILES,
} from './comparisonEngine';
import { createReferenceSampleOffers, normalizeFlightOffer } from './storage';
import { FlightOffer, FxRatesState, SearchQuery } from '../types/flight';
import {
  AddFlightFlowState,
  buildManualFlightOffer,
  cancelAddFlightDialog,
  ManualFlightDraft,
  openAddFlightDialog,
  submitManualFlightOffer,
} from './manualEntry';

const del = AIRPORTS.find((a) => a.iata === 'DEL')!;
const lhr = AIRPORTS.find((a) => a.iata === 'LHR')!;

const sampleQuery: SearchQuery = {
  origin: del,
  destination: lhr,
  departureDate: '2026-12-20',
  returnDate: '2026-12-28',
  tripType: 'round_trip',
  adults: 2,
  children: 1,
  infants: 0,
  travelClass: 'economy',
  directOnly: true,
  preferredAirlines: ['Air India'],
  maxBudget: '150000',
  budgetCurrency: 'INR',
  flexibleDates: false,
  maxStops: '0',
};

test('searchAirports prioritizes exact IATA match and city prefix', () => {
  const res = searchAirports('DEL');
  assert.equal(res[0].iata, 'DEL');
  const london = searchAirports('London');
  assert.ok(london.some((a) => a.iata === 'LHR'));
  assert.ok(london.some((a) => a.iata === 'LGW'));
  const chandigarhByCity = searchAirports('Chandigarh');
  assert.equal(chandigarhByCity[0].iata, 'IXC');
  const chandigarhByCode = searchAirports('IXC');
  assert.equal(chandigarhByCode[0].iata, 'IXC');
});

test('buildProviderSearchLinks creates valid links for all major providers', () => {
  const links = buildProviderSearchLinks(sampleQuery);
  const names = links.map((l) => l.name);
  assert.ok(names.includes('Google Flights'));
  assert.ok(names.includes('Skyscanner'));
  assert.ok(names.includes('Kayak'));
  assert.ok(names.includes('MakeMyTrip'));
  assert.ok(names.includes('ixigo'));
  assert.ok(names.includes('Air India Official'));

  const sky = links.find((l) => l.id === 'skyscanner')!;
  assert.ok(sky.url.includes('/del/lhr/261220/261228/'));
  assert.ok(sky.url.includes('preferdirects=true'));

  const kayak = links.find((l) => l.id === 'kayak')!;
  assert.ok(kayak.url.includes('DEL-LHR/2026-12-20/2026-12-28/2adults/1children'));
});

test('resolveBookingUrl uses verified flight URL when valid and falls back safely otherwise', () => {
  const valid = resolveBookingUrl('https://www.airindia.com/book?id=123', 'Air India', 'DEL', 'LHR', '2026-12-20');
  assert.equal(valid.isFlightSpecific, true);
  assert.equal(valid.url, 'https://www.airindia.com/book?id=123');

  const fallback = resolveBookingUrl('javascript:alert(1)', 'Skyscanner', 'DEL', 'LHR', '2026-12-20');
  assert.equal(fallback.isFlightSpecific, false);
  assert.ok(fallback.url.startsWith('https://www.skyscanner.com/'));
});

test('parseCopiedFlightText extracts airline, times, duration, stops, price, and baggage', () => {
  const raw = 'IndiGo 6E-204 06:15 08:50 2h 35m Non-stop ₹5,420 15kg check-in MakeMyTrip';
  const parsed = parseCopiedFlightText(raw);
  assert.equal(parsed.airline, 'IndiGo');
  assert.equal(parsed.flightNumber, '6E-204');
  assert.equal(parsed.departureTime, '06:15');
  assert.equal(parsed.arrivalTime, '08:50');
  assert.equal(parsed.durationMinutes, 155);
  assert.equal(parsed.stops, 0);
  assert.equal(parsed.currency, 'INR');
  assert.equal(parsed.totalPrice, 5420);
  assert.equal(parsed.provider, 'MakeMyTrip');
});

test('duration parsing and overnight time calculation work cleanly', () => {
  assert.equal(parseDurationToMinutes('11h 20m'), 680);
  assert.equal(formatMinutesToDuration(680), '11h 20m');
  assert.equal(computeDurationFromTimes('23:30', '05:15'), 345);
});

const sampleFlights: FlightOffer[] = [
  {
    id: 'f1',
    originIata: 'DEL',
    destinationIata: 'LHR',
    departureDate: '2026-12-20',
    airline: 'Air India',
    departureTime: '02:45',
    arrivalTime: '07:55',
    durationMinutes: 580,
    stops: 0,
    totalPrice: 50000,
    currency: 'INR',
    passengersCount: 2,
    baggageAllowance: '23kg check-in',
    provider: 'Google Flights',
    isFlightSpecificUrl: false,
    accuracyStatus: 'manual',
    lastCheckedAt: '2026-12-15T10:00:00Z',
  },
  {
    id: 'f2',
    originIata: 'DEL',
    destinationIata: 'LHR',
    departureDate: '2026-12-20',
    airline: 'British Airways',
    departureTime: '09:30',
    arrivalTime: '14:00',
    durationMinutes: 510,
    stops: 0,
    totalPrice: 62000,
    currency: 'INR',
    passengersCount: 2,
    baggageAllowance: '23kg check-in',
    provider: 'Skyscanner',
    isFlightSpecificUrl: false,
    accuracyStatus: 'manual',
    lastCheckedAt: '2026-12-15T10:00:00Z',
  },
  {
    id: 'f3',
    originIata: 'DEL',
    destinationIata: 'LHR',
    departureDate: '2026-12-20',
    airline: 'IndiGo',
    departureTime: '16:10',
    arrivalTime: '02:30',
    durationMinutes: 900,
    stops: 1,
    totalPrice: 41000,
    currency: 'INR',
    passengersCount: 2,
    baggageAllowance: '15kg check-in',
    provider: 'ixigo',
    isFlightSpecificUrl: false,
    accuracyStatus: 'estimated',
    lastCheckedAt: '2026-12-15T10:00:00Z',
  },
];

test('categorizeFlights and filterAndSortFlights rank cheapest and fastest correctly', () => {
  const cats = categorizeFlights(sampleFlights, 'INR', null);
  assert.equal(cats.cheapestId, 'f3');
  assert.equal(cats.fastestId, 'f2');
  assert.ok(cats.directIds.has('f1'));
  assert.ok(cats.directIds.has('f2'));
  assert.ok(!cats.directIds.has('f3'));

  const byPrice = filterAndSortFlights(
    sampleFlights,
    { category: 'all', maxStops: 'any', maxPrice: null, airlineQuery: '', accuracyFilter: 'all' },
    'cheapest_total',
    'INR',
    null
  );
  assert.deepEqual(byPrice.map((f) => f.id), ['f3', 'f1', 'f2']);

  const byDur = filterAndSortFlights(
    sampleFlights,
    { category: 'all', maxStops: 'any', maxPrice: null, airlineQuery: '', accuracyFilter: 'all' },
    'fastest',
    'INR',
    null
  );
  assert.deepEqual(byDur.map((f) => f.id), ['f2', 'f1', 'f3']);
});

test('calculatePriceDifference respects unavailable vs available FX rates', () => {
  const usdFlight: FlightOffer = { ...sampleFlights[0], id: 'usd', totalPrice: 500, currency: 'USD' };
  const diffNoFx = calculatePriceDifference(usdFlight, sampleFlights[2], 'INR', null);
  assert.equal(diffNoFx.comparable, false);

  const fx: FxRatesState = {
    base: 'USD',
    rates: { USD: 1, INR: 84 },
    lastUpdatedAt: '2026-12-15T10:00:00Z',
    source: 'Test',
    available: true,
  };
  const diffWithFx = calculatePriceDifference(usdFlight, sampleFlights[2], 'INR', fx);
  assert.equal(diffWithFx.comparable, true);
  assert.equal(diffWithFx.diffAmount, 42000 - 41000);
});

test('buildComparisonCsv produces valid escaped CSV with formula injection guard', () => {
  const malicious: FlightOffer = { ...sampleFlights[0], airline: '=CMD("calc")' };
  const csv = buildComparisonCsv([malicious]);
  assert.ok(csv.includes("'=CMD"));
  assert.ok(csv.startsWith('Airline,Flight Number,Origin'));
});

test('buildProviderSearchLinks handles one-way, infants, and cabin classes across all 6 providers', () => {
  const oneWayBiz: SearchQuery = {
    ...sampleQuery,
    tripType: 'one_way',
    returnDate: '',
    adults: 1,
    children: 0,
    infants: 1,
    travelClass: 'business',
    directOnly: false,
    maxStops: '1',
  };
  const links = buildProviderSearchLinks(oneWayBiz);

  const gf = links.find((l) => l.id === 'google_flights')!;
  assert.ok(decodeURIComponent(gf.url).includes('one way'));
  assert.ok(decodeURIComponent(gf.url).includes('1 adult'));
  assert.ok(decodeURIComponent(gf.url).includes('1 infant'));
  assert.ok(decodeURIComponent(gf.url).includes('business'));

  const sky = links.find((l) => l.id === 'skyscanner')!;
  assert.ok(sky.url.includes('/del/lhr/261220/?'));
  assert.ok(sky.url.includes('cabinclass=business'));
  assert.ok(sky.url.includes('infants=1'));
  assert.ok(sky.url.includes('rtn=0'));

  const kayak = links.find((l) => l.id === 'kayak')!;
  assert.ok(kayak.url.includes('DEL-LHR/2026-12-20/1adults/1lapinfants/business'));
  assert.ok(kayak.url.includes('stops=~1'));

  const mmt = links.find((l) => l.id === 'makemytrip')!;
  assert.ok(mmt.url.includes('tripType=O'));
  assert.ok(mmt.url.includes('paxType=A-1_C-0_I-1'));
  assert.ok(mmt.url.includes('cabinClass=B'));

  const ixigo = links.find((l) => l.id === 'ixigo')!;
  assert.ok(ixigo.url.includes('from=DEL'));
  assert.ok(ixigo.url.includes('to=LHR'));
  assert.ok(ixigo.url.includes('date=20122026'));
  assert.ok(!ixigo.url.includes('returnDate='));
  assert.ok(ixigo.url.includes('class=b'));
  assert.ok(ixigo.url.includes('infants=1'));

  const airline = links.find((l) => l.id.startsWith('airline_'))!;
  assert.equal(airline.supportsDirectParams, false);
  assert.ok(airline.url.startsWith('https://'));
});

test('categorizeFlights and filterAndSortFlights never falsely compare unconvertible currencies', () => {
  const usdFlight: FlightOffer = {
    ...sampleFlights[0],
    id: 'usd_500',
    totalPrice: 500,
    currency: 'USD',
    durationMinutes: 540,
  };
  const inrFlight: FlightOffer = {
    ...sampleFlights[2],
    id: 'inr_41000',
    totalPrice: 41000,
    currency: 'INR',
    durationMinutes: 900,
  };

  // Without FX rates, 500 USD MUST NOT be ranked cheaper than 41,000 INR
  const blockedCats = categorizeFlights([usdFlight, inrFlight], 'INR', null);
  assert.equal(blockedCats.currencyComparisonBlocked, true);
  assert.equal(blockedCats.cheapestId, null);
  assert.equal(blockedCats.bestValueId, null);
  // Currency-independent duration/direct categories still work safely without comparing prices
  assert.equal(blockedCats.fastestId, 'usd_500');
  assert.equal(blockedCats.bestDirectId, 'usd_500');
  assert.ok(!blockedCats.recommendedIds.has('inr_41000'));
  assert.equal(blockedCats.scoreBreakdownsById['usd_500'].overallScore, null);

  // With FX rates (1 USD = 84 INR => 500 USD = 42,000 INR), INR 41,000 wins cheapest
  const fx: FxRatesState = {
    base: 'USD',
    rates: { USD: 1, INR: 84 },
    lastUpdatedAt: '2026-12-15T10:00:00Z',
    source: 'Test',
    available: true,
  };
  const unblockedCats = categorizeFlights([usdFlight, inrFlight], 'INR', fx);
  assert.equal(unblockedCats.currencyComparisonBlocked, false);
  assert.equal(unblockedCats.cheapestId, 'inr_41000');

  // Max price filter in INR must not drop USD flight when FX is unavailable
  const filteredNoFx = filterAndSortFlights(
    [usdFlight, inrFlight],
    { category: 'all', maxStops: 'any', maxPrice: 45000, airlineQuery: '', accuracyFilter: 'all' },
    'cheapest_total',
    'INR',
    null
  );
  assert.equal(filteredNoFx.length, 2);
});

test('missing or incomplete flight fields sort safely to bottom instead of winning fastest/direct', () => {
  const incomplete: FlightOffer = {
    ...sampleFlights[0],
    id: 'incomplete',
    departureTime: '—',
    arrivalTime: '—',
    durationMinutes: 0,
    stops: -1,
    baggageAllowance: 'Not specified',
  };
  const complete: FlightOffer = { ...sampleFlights[1], id: 'complete' };

  const cats = categorizeFlights([incomplete, complete], 'INR', null);
  assert.equal(cats.fastestId, 'complete');
  assert.ok(!cats.directIds.has('incomplete'));

  const sortedFastest = filterAndSortFlights(
    [incomplete, complete],
    { category: 'all', maxStops: 'any', maxPrice: null, airlineQuery: '', accuracyFilter: 'all' },
    'fastest',
    'INR',
    null
  );
  assert.deepEqual(sortedFastest.map((f) => f.id), ['complete', 'incomplete']);
});

test('parseCopiedFlightText safely rejects dates as flight numbers, invalid times, and zero prices', () => {
  const messy = 'Emirates 2026-12-20 25:99 10:15 PM 11:45 PM $0 1 stop 30kg check-in Kayak';
  const parsed = parseCopiedFlightText(messy);
  assert.equal(parsed.airline, 'Emirates');
  assert.equal(parsed.flightNumber, undefined); // 12-20 must NOT match as flight number
  assert.equal(parsed.departureTime, '22:15'); // 25:99 skipped cleanly
  assert.equal(parsed.arrivalTime, '23:45');
  assert.equal(parsed.stops, 1);
  assert.equal(parsed.totalPrice, undefined); // $0 ignored cleanly
  assert.equal(parsed.provider, 'Kayak');

  const eurSample = parseCopiedFlightText('Lufthansa LH-761 €640 2 stops');
  assert.equal(eurSample.airline, 'Lufthansa');
  assert.equal(eurSample.flightNumber, 'LH-761');
  assert.equal(eurSample.currency, 'EUR');
  assert.equal(eurSample.totalPrice, 640);
  assert.equal(eurSample.stops, 2);
});

const blankDraft: ManualFlightDraft = {
  airline: '',
  flightNumber: '',
  departureTime: '',
  arrivalTime: '',
  durationText: '',
  stops: '-1',
  layoverNote: '',
  totalPrice: '',
  currency: 'INR',
  baggageAllowance: '',
  provider: 'Google Flights',
  bookingUrl: '',
  accuracyStatus: 'manual',
  notes: '',
};

test('Add Flight dialog opens cleanly and cancelling creates 0 flights', () => {
  const initialState: AddFlightFlowState = {
    isOpen: false,
    flights: [...sampleFlights],
  };

  const opened = openAddFlightDialog(initialState, 'Skyscanner');
  assert.equal(opened.isOpen, true);
  assert.equal(opened.preselectedProvider, 'Skyscanner');
  assert.equal(opened.flights.length, sampleFlights.length);

  const cancelled = cancelAddFlightDialog(opened);
  assert.equal(cancelled.isOpen, false);
  assert.equal(cancelled.flights.length, sampleFlights.length);
  assert.deepEqual(
    cancelled.flights.map((f) => f.id),
    sampleFlights.map((f) => f.id)
  );
});

test('Add Flight validation rejects empty airline, non-positive price, bad duration, or bad URL without adding flights', () => {
  const opened = openAddFlightDialog({ isOpen: false, flights: [] });

  const missingAirline = submitManualFlightOffer(
    opened,
    { ...blankDraft, totalPrice: '12000' },
    sampleQuery
  );
  assert.equal(missingAirline.ok, false);
  assert.equal(missingAirline.state.isOpen, true);
  assert.equal(missingAirline.state.flights.length, 0);

  const zeroPrice = submitManualFlightOffer(
    opened,
    { ...blankDraft, airline: 'IndiGo', totalPrice: '0' },
    sampleQuery
  );
  assert.equal(zeroPrice.ok, false);
  assert.equal(zeroPrice.state.flights.length, 0);

  const badDuration = submitManualFlightOffer(
    opened,
    { ...blankDraft, airline: 'IndiGo', totalPrice: '5400', durationText: 'invalid' },
    sampleQuery
  );
  assert.equal(badDuration.ok, false);
  assert.equal(badDuration.state.flights.length, 0);

  const badUrl = submitManualFlightOffer(
    opened,
    { ...blankDraft, airline: 'IndiGo', totalPrice: '5400', bookingUrl: 'ftp://bad.example' },
    sampleQuery
  );
  assert.equal(badUrl.ok, false);
  assert.equal(badUrl.state.flights.length, 0);
});

test('Add Flight with Quick Paste + edit creates exactly 1 record and triggers recommendation recalculation', () => {
  const parsed = parseCopiedFlightText(
    'IndiGo 6E-204 06:15 08:50 2h 35m Non-stop ₹5,420 15kg check-in MakeMyTrip'
  );
  const editedDraft: ManualFlightDraft = {
    ...blankDraft,
    airline: parsed.airline || '',
    flightNumber: parsed.flightNumber || '',
    departureTime: parsed.departureTime || '',
    arrivalTime: parsed.arrivalTime || '',
    durationText: parsed.durationMinutes ? formatMinutesToDuration(parsed.durationMinutes) : '',
    stops: parsed.stops !== undefined ? String(parsed.stops) : '-1',
    totalPrice: '4950', // user edits parsed price before saving
    currency: parsed.currency || 'INR',
    baggageAllowance: parsed.baggageAllowance || '',
    provider: parsed.provider || 'MakeMyTrip',
  };

  const opened = openAddFlightDialog({ isOpen: false, flights: [...sampleFlights] });
  const saved = submitManualFlightOffer(opened, editedDraft, sampleQuery);

  assert.equal(saved.ok, true);
  if (!saved.ok) return;

  assert.equal(saved.state.isOpen, false);
  assert.equal(saved.state.flights.length, sampleFlights.length + 1);
  assert.equal(saved.offer.airline, 'IndiGo');
  assert.equal(saved.offer.flightNumber, '6E-204');
  assert.equal(saved.offer.totalPrice, 4950);
  assert.equal(saved.offer.stops, 0);
  assert.equal(saved.offer.provider, 'MakeMyTrip');
  assert.equal(saved.offer.accuracyStatus, 'manual');

  const updatedCats = categorizeFlights(saved.state.flights, 'INR', null);
  assert.equal(updatedCats.cheapestId, saved.offer.id);
  assert.equal(updatedCats.fastestId, saved.offer.id);
  assert.ok(updatedCats.directIds.has(saved.offer.id));
});

test('all 7 recommendation categories select distinct logical winners on the reference sample set', () => {
  const refs = createReferenceSampleOffers(sampleQuery);
  assert.equal(refs.length, 4);
  assert.ok(refs.every((r) => r.accuracyStatus === 'estimated' || r.accuracyStatus === 'unverified'));

  const cats = categorizeFlights(refs, 'INR', null, 'balanced');
  const byAirline = (name: string) => refs.find((r) => r.airline === name)!.id;

  assert.equal(cats.cheapestId, byAirline('IndiGo')); // ₹39,400 * pax (last item!)
  assert.equal(cats.fastestId, byAirline('British Airways')); // 565m
  assert.equal(cats.bestDirectId, byAirline('Air India')); // 0 stops, cheaper than BA
  assert.equal(cats.bestBaggageValueId, byAirline('Emirates')); // 30kg at ₹42,800 * pax
  assert.equal(cats.bestComfortId, byAirline('British Airways')); // 0 stops, fastest 565m
  assert.equal(cats.bestBudgetId, byAirline('IndiGo')); // cheapest with 1 stop
  assert.equal(cats.bestOverallId, byAirline('Air India')); // balanced non-stop leader

  // Matrix auto-selection MUST include Cheapest (IndiGo) even though it is index 3, with zero duplicates
  const matrixFlights = selectComparisonMatrixFlights(refs, [], cats);
  const matrixIds = matrixFlights.map((f) => f.id);
  assert.equal(new Set(matrixIds).size, matrixIds.length);
  assert.ok(matrixIds.includes(cats.cheapestId!));
  assert.ok(matrixIds.includes(cats.bestOverallId!));
  assert.ok(matrixIds.includes(cats.fastestId!));
  assert.ok(matrixIds.includes(cats.bestDirectId!));
});

test('score calculations normalize available criteria and never award positive points to missing data', () => {
  const completeFlight: FlightOffer = {
    ...sampleFlights[0],
    id: 'complete_a',
    totalPrice: 50000,
    durationMinutes: 500,
    stops: 0,
    baggageAllowance: '23kg check-in + 7kg cabin',
  };
  const missingDataFlight: FlightOffer = {
    ...sampleFlights[0],
    id: 'missing_b',
    totalPrice: 50000,
    durationMinutes: 0,
    stops: -1,
    baggageAllowance: 'Not specified',
    layoverNote: undefined,
  };
  const onlyPriceFlight: FlightOffer = {
    ...sampleFlights[0],
    id: 'only_price_c',
    totalPrice: 40000,
    durationMinutes: 0,
    stops: -1,
    baggageAllowance: 'Not specified',
    layoverNote: undefined,
  };

  const cats = categorizeFlights([completeFlight, missingDataFlight, onlyPriceFlight], 'INR', null);
  const missingBd = cats.scoreBreakdownsById['missing_b'];
  assert.equal(missingBd.overallScore, null); // Only 1 measurable criterion -> withheld
  assert.equal(missingBd.insufficientData, true);
  const bagCrit = missingBd.criteria.find((c) => c.key === 'baggage')!;
  const durCrit = missingBd.criteria.find((c) => c.key === 'duration')!;
  const stopCrit = missingBd.criteria.find((c) => c.key === 'stops')!;
  assert.equal(bagCrit.available, false);
  assert.equal(bagCrit.rawScore, null);
  assert.equal(bagCrit.weightedPoints, 0);
  assert.equal(durCrit.available, false);
  assert.equal(stopCrit.available, false);
  assert.ok(missingBd.missingCriteria.includes('Baggage allowance'));
  assert.ok(missingBd.missingCriteria.includes('Journey duration'));
  assert.ok(missingBd.missingCriteria.includes('Stop count'));

  // Offer missing only baggage still gets normalized across the 4 available criteria
  const noBagOffer: FlightOffer = {
    ...completeFlight,
    id: 'no_bag_d',
    baggageAllowance: 'Not specified',
  };
  const cats2 = categorizeFlights([completeFlight, noBagOffer], 'INR', null);
  const noBagBd = cats2.scoreBreakdownsById['no_bag_d'];
  assert.equal(noBagBd.insufficientData, false);
  assert.ok(noBagBd.overallScore !== null);
  const weightSum = noBagBd.criteria.reduce((s, c) => s + c.effectiveWeight, 0);
  assert.ok(Math.abs(weightSum - 1) < 1e-6);
  assert.equal(noBagBd.criteria.find((c) => c.key === 'baggage')!.weightedPoints, 0);
});

test('mixed-currency offers work when FX succeeds and block price recommendations when FX fails', () => {
  const usdOffer: FlightOffer = {
    ...sampleFlights[0],
    id: 'usd_offer',
    totalPrice: 400,
    currency: 'USD',
    durationMinutes: 500,
    stops: 0,
    baggageAllowance: '23kg check-in',
  };
  const inrOffer: FlightOffer = {
    ...sampleFlights[2],
    id: 'inr_offer',
    totalPrice: 42000,
    currency: 'INR',
    durationMinutes: 700,
    stops: 1,
    layoverNote: '1 stop in DXB (2h)',
    baggageAllowance: '15kg check-in',
  };

  // Failed FX
  const blocked = categorizeFlights([usdOffer, inrOffer], 'INR', {
    base: 'USD',
    rates: {},
    lastUpdatedAt: null,
    source: 'Offline',
    available: false,
  });
  assert.equal(blocked.currencyComparisonBlocked, true);
  assert.equal(blocked.cheapestId, null);
  assert.equal(blocked.bestOverallId, null);
  assert.equal(blocked.bestBaggageValueId, null);
  assert.equal(blocked.bestBudgetId, null);
  assert.equal(blocked.scoreBreakdownsById['usd_offer'].overallScore, null);
  // Duration & comfort remain safely comparable without price
  assert.equal(blocked.fastestId, 'usd_offer');
  assert.equal(blocked.bestComfortId, 'usd_offer');

  // Successful FX (1 USD = 84 INR => $400 = ₹33,600)
  const fxOk: FxRatesState = {
    base: 'USD',
    rates: { USD: 1, INR: 84 },
    lastUpdatedAt: '2026-12-18T10:00:00Z',
    source: 'TestFX',
    available: true,
  };
  const normalized = categorizeFlights([usdOffer, inrOffer], 'INR', fxOk);
  assert.equal(normalized.currencyComparisonBlocked, false);
  assert.equal(normalized.cheapestId, 'usd_offer');
  assert.equal(normalized.bestOverallId, 'usd_offer');
  assert.ok(normalized.scoreBreakdownsById['usd_offer'].overallScore! > 80);
});

test('equal-price and equal-duration offers normalize cleanly to 100 and break ties deterministically', () => {
  const tieA: FlightOffer = {
    ...sampleFlights[0],
    id: 'tie_a',
    totalPrice: 45000,
    durationMinutes: 540,
    stops: 1,
    layoverNote: '1 stop (3h)',
    baggageAllowance: '15kg check-in',
  };
  const tieB: FlightOffer = {
    ...sampleFlights[1],
    id: 'tie_b',
    totalPrice: 45000,
    durationMinutes: 540,
    stops: 0,
    baggageAllowance: '23kg check-in',
  };

  const cats = categorizeFlights([tieA, tieB], 'INR', null);
  assert.equal(cats.scoreBreakdownsById['tie_a'].criteria.find((c) => c.key === 'price')!.rawScore, 100);
  assert.equal(cats.scoreBreakdownsById['tie_b'].criteria.find((c) => c.key === 'price')!.rawScore, 100);
  assert.equal(cats.scoreBreakdownsById['tie_a'].criteria.find((c) => c.key === 'duration')!.rawScore, 100);
  assert.equal(cats.scoreBreakdownsById['tie_b'].criteria.find((c) => c.key === 'duration')!.rawScore, 100);
  // Tie-breaker prefers tie_b (0 stops, higher overall score)
  assert.equal(cats.cheapestId, 'tie_b');
  assert.equal(cats.fastestId, 'tie_b');
});

test('no eligible direct flights yields null Best Direct and explicit empty reason', () => {
  const stopFlights = sampleFlights.map((f) => ({
    ...f,
    stops: 1,
    layoverNote: '1 stop (2h)',
  }));
  const cats = categorizeFlights(stopFlights, 'INR', null);
  assert.equal(cats.bestDirectId, null);
  assert.equal(cats.directIds.size, 0);
  assert.ok(cats.categoryEmptyReasons.best_direct?.includes('No non-stop flights'));
});

test('personalised traveller profiles change weights and shift Best Overall winner', () => {
  assert.ok(TRAVELLER_PROFILES.budget.weights.price > TRAVELLER_PROFILES.balanced.weights.price);
  assert.ok(TRAVELLER_PROFILES.comfort.weights.layover > TRAVELLER_PROFILES.balanced.weights.layover);
  assert.ok(TRAVELLER_PROFILES.baggage.weights.baggage > TRAVELLER_PROFILES.balanced.weights.baggage);
  assert.ok(TRAVELLER_PROFILES.time_saving.weights.duration > TRAVELLER_PROFILES.balanced.weights.duration);

  const refs = createReferenceSampleOffers(sampleQuery);
  const byAirline = (name: string) => refs.find((r) => r.airline === name)!.id;

  // On the reference set, Balanced picks Air India while Budget shifts to cheapest IndiGo
  const balanced = categorizeFlights(refs, 'INR', null, 'balanced');
  const budget = categorizeFlights(refs, 'INR', null, 'budget');
  assert.equal(balanced.bestOverallId, byAirline('Air India'));
  assert.equal(budget.bestOverallId, byAirline('IndiGo'));

  // Under Time-Saving vs Budget: 3h faster non-stop beats cheaper connecting flight
  const slowCheap: FlightOffer = {
    ...refs[0],
    id: 'slow_cheap',
    totalPrice: 40000,
    durationMinutes: 760,
    stops: 1,
    layoverNote: '1 stop (3h)',
    baggageAllowance: '23kg check-in',
  };
  const fastPricier: FlightOffer = {
    ...refs[0],
    id: 'fast_pricier',
    totalPrice: 54000,
    durationMinutes: 510,
    stops: 0,
    baggageAllowance: '23kg check-in',
  };
  assert.equal(categorizeFlights([slowCheap, fastPricier], 'INR', null, 'budget').bestOverallId, 'slow_cheap');
  assert.equal(categorizeFlights([slowCheap, fastPricier], 'INR', null, 'time_saving').bestOverallId, 'fast_pricier');
  assert.equal(categorizeFlights([slowCheap, fastPricier], 'INR', null, 'comfort').bestOverallId, 'fast_pricier');

  // Under Baggage-Focused Traveller, a 30kg allowance flips Best Overall over a cabin-only cheaper flight
  const liteFare: FlightOffer = {
    ...refs[0],
    id: 'lite_fare',
    totalPrice: 45000,
    durationMinutes: 560,
    stops: 0,
    baggageAllowance: 'No check-in (7kg cabin only)',
  };
  const heavyBagFare: FlightOffer = {
    ...refs[0],
    id: 'heavy_bag_fare',
    totalPrice: 49500,
    durationMinutes: 575,
    stops: 0,
    baggageAllowance: '30kg check-in + 7kg cabin',
  };
  assert.equal(categorizeFlights([liteFare, heavyBagFare], 'INR', null, 'budget').bestOverallId, 'lite_fare');
  assert.equal(categorizeFlights([liteFare, heavyBagFare], 'INR', null, 'baggage').bestOverallId, 'heavy_bag_fare');
});

test('Recommended category strictly excludes unqualified offers and includes explanations and trade-offs', () => {
  const refs = createReferenceSampleOffers(sampleQuery);
  const unqualifiedOffer: FlightOffer = {
    ...refs[0],
    id: 'unqualified_slow_expensive',
    airline: 'Overpriced Regional',
    totalPrice: 250000, // Above all 3-pax reference fares (₹118.2k–₹164.7k)
    durationMinutes: 1400,
    stops: 2,
    layoverNote: '2 stops (8h overnight)',
    baggageAllowance: 'No check-in (7kg cabin only)',
    accuracyStatus: 'manual',
  };

  const all = [...refs, unqualifiedOffer];
  const cats = categorizeFlights(all, 'INR', null, 'balanced');

  assert.equal(cats.qualificationsById['unqualified_slow_expensive'].length, 0);
  assert.ok(!cats.recommendedIds.has('unqualified_slow_expensive'));

  const recommended = filterAndSortFlights(
    all,
    { category: 'recommended', maxStops: 'any', maxPrice: null, airlineQuery: '', accuracyFilter: 'all' },
    'best_value',
    'INR',
    null,
    'balanced'
  );

  assert.ok(!recommended.some((f) => f.id === 'unqualified_slow_expensive'));
  for (const rec of recommended) {
    const quals = cats.qualificationsById[rec.id];
    const bd = cats.scoreBreakdownsById[rec.id];
    assert.ok(quals.length > 0);
    assert.ok(quals.every((q) => q.label && q.reason));
    assert.ok(bd.overallScore !== null);
    assert.ok(bd.summaryReasons.length > 0);
    assert.ok(bd.tradeOffs.length > 0);
  }
});

test('Quick Paste Test A — Structured snippet extracts all fields accurately', () => {
  const input =
    'British Airways BA-117 DEL-LHR 2027-03-15 14:30 18:45 9h 15m Non-stop £685 GBP 23kg Google Flights';
  const parsed = parseCopiedFlightText(input);
  assert.equal(parsed.airline, 'British Airways');
  assert.equal(parsed.flightNumber, 'BA-117');
  assert.equal(parsed.originAirportCode, 'DEL');
  assert.equal(parsed.destinationAirportCode, 'LHR');
  assert.equal(parsed.departureDate, '2027-03-15');
  assert.equal(parsed.departureTime, '14:30');
  assert.equal(parsed.arrivalTime, '18:45');
  assert.equal(parsed.durationMinutes, 555);
  assert.equal(parsed.stops, 0);
  assert.equal(parsed.totalPrice, 685);
  assert.equal(parsed.currency, 'GBP');
  assert.equal(parsed.priceCandidates.length, 1);
  assert.equal(parsed.baggageAllowance, '23kg');
  assert.equal(parsed.provider, 'Google Flights');
  assert.equal(parsed.confirmationRequiredFields.length, 0);
});

test('Quick Paste Test B — Messy text handles duration without corrupting price, flags dual fares and yearless date', () => {
  const input =
    "hey so like we found this flight from delhi to london it's with air india or something AI161? leaving jan 15 dep 2:45am arr 7:55am takes like 9 hours 40 mins no stops price is 48500 rs or about 580 bucks check google flights for it";
  const parsed = parseCopiedFlightText(input, new Date('2026-12-18T10:00:00Z'));

  assert.equal(parsed.airline, 'Air India');
  assert.equal(parsed.flightNumber, 'AI-161');
  assert.equal(parsed.originAirportCode, 'DEL');
  assert.equal(parsed.destinationAirportCode, 'LHR');
  assert.equal(parsed.departureTime, '02:45');
  assert.equal(parsed.arrivalTime, '07:55');
  assert.equal(parsed.durationMinutes, 580);
  assert.equal(parsed.stops, 0);
  assert.equal(parsed.provider, 'Google Flights');

  // Duration number 40 MUST NOT become price, and dual fares require confirmation
  assert.equal(parsed.totalPrice, undefined);
  assert.equal(parsed.currency, undefined);
  assert.equal(parsed.priceCandidates.length, 2);
  assert.deepEqual(
    parsed.priceCandidates.map((c) => ({ currency: c.currency, amount: c.amount })),
    [
      { currency: 'INR', amount: 48500 },
      { currency: 'USD', amount: 580 },
    ]
  );
  assert.ok(parsed.confirmationRequiredFields.includes('price'));

  // Yearless date "jan 15" MUST NOT silently assume a year
  assert.equal(parsed.departureDate, undefined);
  assert.equal(parsed.dateCandidate?.ambiguousYear, true);
  assert.ok(parsed.dateCandidate?.suggestedDates.includes('2027-01-15'));
  assert.ok(parsed.confirmationRequiredFields.includes('departureDate'));
});

test('Quick Paste Test C — Simple city-to-city route, full month date, nonstop, INR fare', () => {
  const parsed = parseCopiedFlightText('IndiGo 6E1401 Delhi to Mumbai 20 December 2027 nonstop ₹6500');
  assert.equal(parsed.airline, 'IndiGo');
  assert.equal(parsed.flightNumber, '6E-1401');
  assert.equal(parsed.originAirportCode, 'DEL');
  assert.equal(parsed.destinationAirportCode, 'BOM');
  assert.equal(parsed.departureDate, '2027-12-20');
  assert.equal(parsed.stops, 0);
  assert.equal(parsed.totalPrice, 6500);
  assert.equal(parsed.currency, 'INR');
});

test('Quick Paste Test D — Multiple currencies detected without silent selection', () => {
  const parsed = parseCopiedFlightText('Emirates EK511 DEL-DXB $450 or AED 1650');
  assert.equal(parsed.airline, 'Emirates');
  assert.equal(parsed.flightNumber, 'EK-511');
  assert.equal(parsed.originAirportCode, 'DEL');
  assert.equal(parsed.destinationAirportCode, 'DXB');
  assert.equal(parsed.totalPrice, undefined);
  assert.equal(parsed.currency, undefined);
  assert.equal(parsed.priceCandidates.length, 2);
  assert.deepEqual(
    parsed.priceCandidates.map((c) => `${c.currency}:${c.amount}`),
    ['USD:450', 'AED:1650']
  );
  assert.ok(parsed.confirmationRequiredFields.includes('price'));
});

test('Quick Paste Test E — Missing fare is flagged without fabricating a price', () => {
  const parsed = parseCopiedFlightText('Air India AI161 Delhi to London 10 January 2027 nonstop');
  assert.equal(parsed.airline, 'Air India');
  assert.equal(parsed.flightNumber, 'AI-161');
  assert.equal(parsed.originAirportCode, 'DEL');
  assert.equal(parsed.destinationAirportCode, 'LHR');
  assert.equal(parsed.departureDate, '2027-01-10');
  assert.equal(parsed.stops, 0);
  assert.equal(parsed.totalPrice, undefined);
  assert.equal(parsed.priceCandidates.length, 0);
  assert.ok(parsed.missingFields.includes('Price & currency'));
});

test('legacy saved flight offers normalize cleanly without fabricating missing routes or dates', () => {
  const legacyRaw = {
    id: 'legacy_1',
    originIata: 'BOM',
    destinationIata: 'DXB',
    departureDate: '',
    airline: 'Emirates',
    departureTime: '10:00',
    arrivalTime: '12:00',
    durationMinutes: 210,
    stops: 0,
    totalPrice: 22000,
    currency: 'INR' as const,
    passengersCount: 1,
    baggageAllowance: '30kg',
    provider: 'Kayak',
    isFlightSpecificUrl: false,
    accuracyStatus: 'manual' as const,
    lastCheckedAt: '2026-01-01T00:00:00Z',
  };
  const normalized = normalizeFlightOffer(legacyRaw);
  assert.equal(normalized.originAirportCode, 'BOM');
  assert.equal(normalized.destinationAirportCode, 'DXB');
  assert.equal(normalized.originAirport, 'Mumbai (BOM)');
  assert.equal(normalized.destinationAirport, 'Dubai (DXB)');
  assert.equal(normalized.departureDate, ''); // Not fabricated!
  assert.equal(normalized.tripDirection, 'unknown');
});

test('manual form validation rejects identical route, bad dates, and duplicate submissions', () => {
  const bom = AIRPORTS.find((a) => a.iata === 'BOM')!;
  const sameAirport = buildManualFlightOffer(
    {
      ...blankDraft,
      airline: 'IndiGo',
      originAirport: del,
      destinationAirport: del,
      departureDate: '2027-03-15',
      totalPrice: '6500',
    },
    sampleQuery
  );
  assert.equal(sameAirport.ok, false);
  if (!sameAirport.ok) {
    assert.ok(sameAirport.fieldErrors.destinationAirport);
  }

  const arrivalBeforeDep = buildManualFlightOffer(
    {
      ...blankDraft,
      airline: 'IndiGo',
      originAirport: del,
      destinationAirport: bom,
      departureDate: '2027-03-15',
      arrivalDate: '2027-03-14',
      totalPrice: '6500',
    },
    sampleQuery
  );
  assert.equal(arrivalBeforeDep.ok, false);
  if (!arrivalBeforeDep.ok) {
    assert.ok(arrivalBeforeDep.fieldErrors.arrivalDate);
  }

  // Valid flight saves with new route/date/direction fields and duplicate guard blocks accidental resubmit
  const validDraft: ManualFlightDraft = {
    ...blankDraft,
    airline: 'IndiGo',
    flightNumber: '6E-1401',
    originAirport: del,
    destinationAirport: bom,
    departureDate: '2027-03-15',
    arrivalDate: '2027-03-15',
    tripDirection: 'outbound',
    departureTime: '08:00',
    arrivalTime: '10:15',
    totalPrice: '6500',
    farePassengersCount: 1,
  };
  const first = buildManualFlightOffer(validDraft, sampleQuery, []);
  assert.equal(first.ok, true);
  if (!first.ok) return;
  assert.equal(first.offer.originAirportCode, 'DEL');
  assert.equal(first.offer.destinationAirportCode, 'BOM');
  assert.equal(first.offer.originAirport, 'New Delhi (DEL)');
  assert.equal(first.offer.destinationAirport, 'Mumbai (BOM)');
  assert.equal(first.offer.departureDate, '2027-03-15');
  assert.equal(first.offer.tripDirection, 'outbound');

  const dup = buildManualFlightOffer(validDraft, sampleQuery, [first.offer]);
  assert.equal(dup.ok, false);
});

test('different routes and outbound/return directions are isolated in comparisons and groups', () => {
  const delLhr: FlightOffer = {
    ...sampleFlights[0],
    id: 'del_lhr_out',
    originAirportCode: 'DEL',
    destinationAirportCode: 'LHR',
    originIata: 'DEL',
    destinationIata: 'LHR',
    departureDate: '2027-03-15',
    tripDirection: 'outbound',
  };
  const delBom: FlightOffer = {
    ...sampleFlights[1],
    id: 'del_bom_out',
    originAirportCode: 'DEL',
    destinationAirportCode: 'BOM',
    originIata: 'DEL',
    destinationIata: 'BOM',
    departureDate: '2027-03-15',
    tripDirection: 'outbound',
  };
  const lhrDelReturn: FlightOffer = {
    ...sampleFlights[2],
    id: 'lhr_del_ret',
    originAirportCode: 'DEL',
    destinationAirportCode: 'LHR',
    originIata: 'DEL',
    destinationIata: 'LHR',
    departureDate: '2027-03-22',
    tripDirection: 'return',
  };

  // Mixed routes MUST NOT be ranked directly
  const mixedRouteCats = categorizeFlights([delLhr, delBom], 'INR', null);
  assert.equal(mixedRouteCats.routeComparisonBlocked, true);
  assert.equal(mixedRouteCats.cheapestId, null);
  assert.equal(mixedRouteCats.bestOverallId, null);

  // Mixed outbound & return MUST NOT be ranked directly
  const mixedDirCats = categorizeFlights([delLhr, lhrDelReturn], 'INR', null);
  assert.equal(mixedDirCats.directionComparisonBlocked, true);
  assert.equal(mixedDirCats.cheapestId, null);

  // Comparison groups cleanly separate routes and directions
  const groups = buildComparisonGroups([delLhr, delBom, lhrDelReturn]);
  assert.equal(groups.length, 3);
  assert.ok(groups.some((g) => g.routeKey === 'DEL → LHR' && g.direction === 'outbound'));
  assert.ok(groups.some((g) => g.routeKey === 'DEL → BOM' && g.direction === 'outbound'));
  assert.ok(groups.some((g) => g.routeKey === 'DEL → LHR' && g.direction === 'return'));
});

test('CSV export includes all Phase 5 columns, respects subsets, escapes quotes/Unicode, and prevents formula injection', () => {
  const offerA: FlightOffer = {
    ...sampleFlights[0],
    id: 'csv_a',
    originAirport: 'New Delhi (DEL)',
    originAirportCode: 'DEL',
    destinationAirport: 'London (LHR)',
    destinationAirportCode: 'LHR',
    tripDirection: 'outbound',
    airline: 'Air India, "Flagship"',
    layoverNote: 'Line1\nLine2',
    notes: '=HYPERLINK("http://evil.example")',
    baggageAllowance: '23kg ₹0 fee',
  };
  const offerB: FlightOffer = {
    ...sampleFlights[1],
    id: 'csv_b',
    airline: '+SUM(1,2)',
  };

  const csvAll = buildComparisonCsv([offerA, offerB], {
    displayCurrency: 'INR',
    travellerProfile: 'budget',
  });

  const lines = csvAll.split('\r\n');
  const header = lines[0];
  assert.ok(header.startsWith('Airline,Flight Number,Origin,Destination,Departure Date'));
  assert.ok(header.includes('Recommendation Score'));
  assert.ok(header.includes('Recommendation Categories'));
  assert.ok(header.includes('Traveller Profile'));
  assert.ok(header.includes('Display Currency'));
  assert.ok(csvAll.includes('"Air India, ""Flagship"""'));
  assert.ok(csvAll.includes('23kg ₹0 fee'));
  assert.ok(csvAll.includes("'+SUM(1,2)"));
  assert.ok(csvAll.includes('Budget Traveller'));

  // Subset export only emits the selected flights
  const csvFiltered = buildComparisonCsv([offerA], {
    displayCurrency: 'INR',
    travellerProfile: 'balanced',
  });
  assert.ok(csvFiltered.includes('Air India'));
  assert.ok(!csvFiltered.includes('SUM(1,2)'));

  const fname = buildExportFilename('matrix', new Date('2027-03-15T12:00:00Z'));
  assert.equal(fname, 'flyfinder-matrix-2027-03-15.csv');
});




