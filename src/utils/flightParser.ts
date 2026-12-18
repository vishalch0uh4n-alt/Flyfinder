import { AIRLINES, AIRPORTS, findAirlineByName } from '../data/airports';
import { Airport, CurrencyCode } from '../types/flight';

export interface FareCandidate {
  amount: number;
  currency: CurrencyCode;
  rawText: string;
}

export interface DateCandidate {
  rawText: string;
  month: number;
  day: number;
  year: number | null;
  ambiguousYear: boolean;
  resolvedIso?: string;
  suggestedDates: string[];
}

export interface ExtractedFieldItem {
  key: string;
  label: string;
  value: string;
  confirmed: boolean;
}

export interface AmbiguousFieldNotice {
  key: 'price' | 'departureDate' | 'route';
  label: string;
  reason: string;
}

export interface ParsedFlightDraft {
  airline?: string;
  flightNumber?: string;
  originAirport?: Airport;
  originAirportCode?: string;
  destinationAirport?: Airport;
  destinationAirportCode?: string;
  departureDate?: string;
  dateCandidate?: DateCandidate;
  departureTime?: string;
  arrivalTime?: string;
  durationMinutes?: number;
  durationSource?: 'explicit' | 'computed_from_times';
  stops?: number;
  totalPrice?: number;
  currency?: CurrencyCode;
  priceCandidates: FareCandidate[];
  baggageAllowance?: string;
  provider?: string;
  extractedFields: ExtractedFieldItem[];
  missingFields: string[];
  ambiguousFields: AmbiguousFieldNotice[];
  confirmationRequiredFields: Array<'price' | 'departureDate'>;
}

const MONTH_MAP: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

const CITY_ALIASES: Record<string, string> = {
  delhi: 'DEL',
  'new delhi': 'DEL',
  bombay: 'BOM',
  mumbai: 'BOM',
  bangalore: 'BLR',
  bengaluru: 'BLR',
  calcutta: 'CCU',
  kolkata: 'CCU',
  madras: 'MAA',
  chennai: 'MAA',
  london: 'LHR',
  'new york': 'JFK',
  nyc: 'JFK',
  tokyo: 'NRT',
  paris: 'CDG',
  dubai: 'DXB',
  goa: 'GOI',
  chandigarh: 'IXC',
  singapore: 'SIN',
  bangkok: 'BKK',
  'hong kong': 'HKG',
  'kuala lumpur': 'KUL',
  'san francisco': 'SFO',
  'los angeles': 'LAX',
  washington: 'IAD',
};

function buildCityAirportLookup(): Array<{ term: string; airport: Airport }> {
  const entries: Array<{ term: string; airport: Airport }> = [];
  const seenTerms = new Set<string>();

  for (const [alias, iata] of Object.entries(CITY_ALIASES)) {
    const airport = AIRPORTS.find((a) => a.iata === iata);
    if (airport && !seenTerms.has(alias)) {
      entries.push({ term: alias, airport });
      seenTerms.add(alias);
    }
  }

  for (const airport of AIRPORTS) {
    const cityKey = airport.city.toLowerCase();
    if (!seenTerms.has(cityKey)) {
      entries.push({ term: cityKey, airport });
      seenTerms.add(cityKey);
    }
    const baseCity = cityKey.replace(/\s*\([^)]*\)/g, '').trim();
    if (baseCity && !seenTerms.has(baseCity)) {
      entries.push({ term: baseCity, airport });
      seenTerms.add(baseCity);
    }
  }

  // Sort longest term first so "new delhi" matches before "delhi"
  return entries.sort((a, b) => b.term.length - a.term.length);
}

const CITY_AIRPORT_ENTRIES = buildCityAirportLookup();

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const d = new Date(Date.UTC(year, month - 1, day));
  return (
    d.getUTCFullYear() === year &&
    d.getUTCMonth() === month - 1 &&
    d.getUTCDate() === day
  );
}

function toIsoDate(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function maskRange(chars: string[], start: number, end: number): void {
  for (let i = Math.max(0, start); i < Math.min(chars.length, end); i++) {
    chars[i] = ' ';
  }
}

export function formatAirportLabel(airport: Airport): string {
  return `${airport.city} (${airport.iata})`;
}

export function resolveAirportByCodeOrName(input: string): Airport | null {
  const cleaned = input.trim();
  if (!cleaned) return null;
  const upper = cleaned.toUpperCase();
  const byExactCode = AIRPORTS.find((a) => a.iata.toUpperCase() === upper);
  if (byExactCode) return byExactCode;

  const lower = cleaned.toLowerCase();
  const byLookup = CITY_AIRPORT_ENTRIES.find((e) => e.term === lower);
  if (byLookup) return byLookup.airport;

  if (/^[A-Z]{3}$/.test(upper)) {
    return {
      iata: upper,
      city: upper,
      name: 'Custom 3-letter IATA airport code',
      country: 'Custom',
      region: 'Custom',
    };
  }
  return null;
}

export function parseDurationToMinutes(text: string): number | null {
  const hrMinMatch = text.match(
    /\b(\d+)\s*(?:h|hr|hrs|hour|hours)\b(?:\s*(?:and\s*)?(\d+)\s*(?:m|min|mins|minute|minutes)\b)?/i
  );
  if (hrMinMatch) {
    const hrs = Number(hrMinMatch[1] || 0);
    const mins = Number(hrMinMatch[2] || 0);
    const total = hrs * 60 + mins;
    return total > 0 ? total : null;
  }
  const minsOnlyMatch = text.match(/\b(\d+)\s*(?:m|min|mins|minute|minutes)\b/i);
  if (minsOnlyMatch) {
    const m = Number(minsOnlyMatch[1]);
    return m > 0 ? m : null;
  }
  return null;
}

export function formatMinutesToDuration(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes <= 0) return '—';
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function computeDurationFromTimes(depTime: string, arrTime: string): number | null {
  const depMatch = depTime.match(/^(\d{1,2}):(\d{2})$/);
  const arrMatch = arrTime.match(/^(\d{1,2}):(\d{2})$/);
  if (!depMatch || !arrMatch) return null;

  const depMins = Number(depMatch[1]) * 60 + Number(depMatch[2]);
  let arrMins = Number(arrMatch[1]) * 60 + Number(arrMatch[2]);
  if (arrMins < depMins) {
    arrMins += 24 * 60; // Overnight arrival
  }
  const diff = arrMins - depMins;
  return diff > 0 ? diff : null;
}

export function parseCopiedFlightText(
  rawText: string,
  referenceDate: Date = new Date()
): ParsedFlightDraft {
  const text = rawText.trim();
  const result: ParsedFlightDraft = {
    priceCandidates: [],
    extractedFields: [],
    missingFields: [],
    ambiguousFields: [],
    confirmationRequiredFields: [],
  };
  if (!text) return result;

  const maskedChars = text.split('');

  // 1. Airline detection (longest airline name first so "Air India Express" wins over "Air India")
  const airlinesSorted = [...AIRLINES].sort((a, b) => b.name.length - a.name.length);
  for (const airline of airlinesSorted) {
    const pattern = new RegExp(`\\b${escapeRegExp(airline.name)}\\b`, 'i');
    const match = pattern.exec(text);
    if (match) {
      result.airline = airline.name;
      break;
    }
  }

  // 2. Provider detection early (and mask so provider words don't confuse city matching)
  const providerHints = ['Google Flights', 'Skyscanner', 'Kayak', 'MakeMyTrip', 'ixigo'];
  for (const p of providerHints) {
    const pMatch = new RegExp(`\\b${escapeRegExp(p)}\\b`, 'i').exec(text);
    if (pMatch) {
      result.provider = p;
      break;
    }
  }

  // 3. Date extraction (mask matched date spans so numbers don't bleed into prices or flight numbers)
  const isoMatch = /\b(20\d{2})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])\b/.exec(text);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]);
    const d = Number(isoMatch[3]);
    if (isValidCalendarDate(y, m, d)) {
      const iso = toIsoDate(y, m, d);
      result.departureDate = iso;
      result.dateCandidate = {
        rawText: isoMatch[0],
        month: m,
        day: d,
        year: y,
        ambiguousYear: false,
        resolvedIso: iso,
        suggestedDates: [iso],
      };
      maskRange(maskedChars, isoMatch.index, isoMatch.index + isoMatch[0].length);
    }
  }

  const monthRegexPart =
    '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';

  if (!result.dateCandidate) {
    const dmyWithYear = new RegExp(
      `\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+${monthRegexPart}[,\\s]+(20\\d{2})\\b`,
      'i'
    ).exec(text);
    const mdyWithYear = new RegExp(
      `\\b${monthRegexPart}\\s+(\\d{1,2})(?:st|nd|rd|th)?[,\\s]+(20\\d{2})\\b`,
      'i'
    ).exec(text);

    if (dmyWithYear) {
      const d = Number(dmyWithYear[1]);
      const m = MONTH_MAP[dmyWithYear[2].toLowerCase()];
      const y = Number(dmyWithYear[3]);
      if (m && isValidCalendarDate(y, m, d)) {
        const iso = toIsoDate(y, m, d);
        result.departureDate = iso;
        result.dateCandidate = {
          rawText: dmyWithYear[0],
          month: m,
          day: d,
          year: y,
          ambiguousYear: false,
          resolvedIso: iso,
          suggestedDates: [iso],
        };
        maskRange(maskedChars, dmyWithYear.index, dmyWithYear.index + dmyWithYear[0].length);
      }
    } else if (mdyWithYear) {
      const m = MONTH_MAP[mdyWithYear[1].toLowerCase()];
      const d = Number(mdyWithYear[2]);
      const y = Number(mdyWithYear[3]);
      if (m && isValidCalendarDate(y, m, d)) {
        const iso = toIsoDate(y, m, d);
        result.departureDate = iso;
        result.dateCandidate = {
          rawText: mdyWithYear[0],
          month: m,
          day: d,
          year: y,
          ambiguousYear: false,
          resolvedIso: iso,
          suggestedDates: [iso],
        };
        maskRange(maskedChars, mdyWithYear.index, mdyWithYear.index + mdyWithYear[0].length);
      }
    }
  }

  // Yearless date detection -> flag for user confirmation instead of silently guessing a year
  if (!result.dateCandidate) {
    const mdyNoYear = new RegExp(
      `\\b${monthRegexPart}\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?!\\s*(?::|am|pm|kg|h|hr|hrs|hour|hours|m|min|mins))`,
      'i'
    ).exec(text);
    const dmyNoYear = new RegExp(
      `\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+${monthRegexPart}\\b`,
      'i'
    ).exec(text);

    const picked = mdyNoYear || dmyNoYear;
    if (picked) {
      const m = mdyNoYear
        ? MONTH_MAP[mdyNoYear[1].toLowerCase()]
        : MONTH_MAP[dmyNoYear![2].toLowerCase()];
      const d = mdyNoYear ? Number(mdyNoYear[2]) : Number(dmyNoYear![1]);
      if (m && isValidCalendarDate(2028, m, d)) {
        const curYear = referenceDate.getFullYear();
        const curMonth = referenceDate.getMonth() + 1;
        const curDay = referenceDate.getDate();
        const isPastThisYear = m < curMonth || (m === curMonth && d < curDay);
        const primaryYear = isPastThisYear ? curYear + 1 : curYear;
        const secondaryYear = isPastThisYear ? curYear : curYear + 1;
        const suggestedDates = [primaryYear, secondaryYear]
          .filter((yr) => isValidCalendarDate(yr, m, d))
          .map((yr) => toIsoDate(yr, m, d));

        result.dateCandidate = {
          rawText: picked[0],
          month: m,
          day: d,
          year: null,
          ambiguousYear: true,
          suggestedDates,
        };
        result.ambiguousFields.push({
          key: 'departureDate',
          label: 'Departure date year missing',
          reason: `"${picked[0]}" has no year. Confirm the travel year (e.g. ${suggestedDates.join(' or ')}) before saving.`,
        });
        result.confirmationRequiredFields.push('departureDate');
        maskRange(maskedChars, picked.index, picked.index + picked[0].length);
      }
    }
  }

  // 4. Flight number (normalized CODE-NUM; mask matched span)
  const knownCodesPattern = AIRLINES.map((a) => escapeRegExp(a.code)).join('|');
  const knownFnRegex = new RegExp(`\\b(${knownCodesPattern})[-\\s]?(\\d{2,4})\\b`, 'gi');
  const textAfterDateMask = maskedChars.join('');
  let fnMatch = knownFnRegex.exec(textAfterDateMask);

  if (!fnMatch) {
    const excludedCodes = new Set([
      'RS',
      'KG',
      'HR',
      'AM',
      'PM',
      'ON',
      'TO',
      'IN',
      'AT',
      'BY',
      'OR',
      'AD',
      'BC',
      'NO',
    ]);
    const genericMatches = Array.from(
      textAfterDateMask.matchAll(/(?<![A-Z0-9-])(?=[A-Z0-9]*[A-Z])([A-Z0-9]{2})[-\s]?(\d{2,4})\b/g)
    );
    const validGeneric = genericMatches.find((m) => !excludedCodes.has(m[1].toUpperCase()));
    if (validGeneric) {
      fnMatch = validGeneric as RegExpExecArray;
    }
  }

  if (fnMatch && fnMatch.index !== undefined) {
    const code = fnMatch[1].toUpperCase();
    const num = fnMatch[2];
    result.flightNumber = `${code}-${num}`;
    if (!result.airline) {
      const matchedAirline = findAirlineByName(code);
      if (matchedAirline) {
        result.airline = matchedAirline.name;
      }
    }
    maskRange(maskedChars, fnMatch.index, fnMatch.index + fnMatch[0].length);
  }

  // 5. Departure & Arrival times (HH:MM or H:MM AM/PM) — mask matched spans
  const timeMatches = Array.from(
    maskedChars.join('').matchAll(/\b(\d{1,2}):(\d{2})(?:\s*(AM|PM))?\b/gi)
  );
  const normalizeTime = (match: RegExpMatchArray): string | null => {
    let hour = Number(match[1]);
    const minNum = Number(match[2]);
    const ampm = match[3]?.toUpperCase();
    if (!Number.isFinite(hour) || !Number.isFinite(minNum) || minNum < 0 || minNum > 59) {
      return null;
    }
    if (ampm) {
      if (hour < 1 || hour > 12) return null;
      if (ampm === 'PM' && hour < 12) hour += 12;
      if (ampm === 'AM' && hour === 12) hour = 0;
    } else if (hour < 0 || hour > 23) {
      return null;
    }
    return `${String(hour).padStart(2, '0')}:${String(minNum).padStart(2, '0')}`;
  };

  const validTimes: string[] = [];
  for (const m of timeMatches) {
    const norm = normalizeTime(m);
    if (norm) {
      validTimes.push(norm);
    }
    if (m.index !== undefined) {
      maskRange(maskedChars, m.index, m.index + m[0].length);
    }
  }
  if (validTimes.length >= 1) result.departureTime = validTimes[0];
  if (validTimes.length >= 2) result.arrivalTime = validTimes[1];

  // 6. Duration — extract explicit duration & mask its numbers so they NEVER become prices
  const durInput = maskedChars.join('');
  const hrMinRegex =
    /\b(\d+)\s*(?:h|hr|hrs|hour|hours)\b(?:\s*(?:and\s*)?(\d+)\s*(?:m|min|mins|minute|minutes)\b)?/i;
  const minsOnlyRegex = /\b(\d+)\s*(?:m|min|mins|minute|minutes)\b/i;

  const hrMinExec = hrMinRegex.exec(durInput);
  if (hrMinExec) {
    const total = Number(hrMinExec[1] || 0) * 60 + Number(hrMinExec[2] || 0);
    if (total > 0) {
      result.durationMinutes = total;
      result.durationSource = 'explicit';
    }
    maskRange(maskedChars, hrMinExec.index, hrMinExec.index + hrMinExec[0].length);
  } else {
    const minsExec = minsOnlyRegex.exec(durInput);
    if (minsExec) {
      const total = Number(minsExec[1]);
      if (total > 0) {
        result.durationMinutes = total;
        result.durationSource = 'explicit';
      }
      maskRange(maskedChars, minsExec.index, minsExec.index + minsExec[0].length);
    } else if (result.departureTime && result.arrivalTime) {
      const computed = computeDurationFromTimes(result.departureTime, result.arrivalTime);
      if (computed) {
        result.durationMinutes = computed;
        result.durationSource = 'computed_from_times';
      }
    }
  }

  // 7. Stops — handle Non-stop, Nonstop, Direct, No stops, Zero stops, One/Two/Three stops, N stops
  const stopsInput = maskedChars.join('');
  const zeroStopsMatch = /\b(?:non[\s-]?stop|nonstop|direct|no\s+stops?|zero\s+stops?|0\s+stops?)\b/i.exec(
    stopsInput
  );
  if (zeroStopsMatch) {
    result.stops = 0;
    maskRange(maskedChars, zeroStopsMatch.index, zeroStopsMatch.index + zeroStopsMatch[0].length);
  } else {
    const wordStopsMatch = /\b(one|two|three|1|2|3|\d+)\s+stops?\b/i.exec(stopsInput);
    if (wordStopsMatch) {
      const token = wordStopsMatch[1].toLowerCase();
      const map: Record<string, number> = { one: 1, two: 2, three: 3 };
      result.stops = map[token] ?? Number(token);
      maskRange(maskedChars, wordStopsMatch.index, wordStopsMatch.index + wordStopsMatch[0].length);
    }
  }

  // 8. Baggage allowance — mask matched span so "23kg" never interferes with price
  const bagMatch =
    /\b(\d+\s*kg(?:\s*\+\s*\d+\s*kg)?(?:\s*(?:check-?in|checked|baggage|cabin))?)/i.exec(
      maskedChars.join('')
    );
  if (bagMatch) {
    result.baggageAllowance = bagMatch[1].trim();
    maskRange(maskedChars, bagMatch.index, bagMatch.index + bagMatch[0].length);
  }

  // 9. Route extraction (IATA pairs like DEL-LHR / DEL-DXB OR city names like "Delhi to London")
  const currencyCodes = new Set(['INR', 'USD', 'EUR', 'GBP', 'AED', 'SGD']);
  const airportSet = new Set(AIRPORTS.map((a) => a.iata.toUpperCase()));

  const iataPairMatches = Array.from(
    text.matchAll(/\b([A-Za-z]{3})\s*(?:-|→|->|\bto\b)\s*([A-Za-z]{3})\b/g)
  );
  for (const m of iataPairMatches) {
    const c1 = m[1].toUpperCase();
    const c2 = m[2].toUpperCase();
    if (currencyCodes.has(c1) || currencyCodes.has(c2)) continue;
    if (c1 === c2) continue;
    const exactMatchBoth = m[1] === c1 && m[2] === c2;
    if ((airportSet.has(c1) && airportSet.has(c2)) || exactMatchBoth) {
      const orig = resolveAirportByCodeOrName(c1);
      const dest = resolveAirportByCodeOrName(c2);
      if (orig && dest) {
        result.originAirport = orig;
        result.originAirportCode = orig.iata;
        result.destinationAirport = dest;
        result.destinationAirportCode = dest.iata;
        break;
      }
    }
  }

  if (!result.originAirport || !result.destinationAirport) {
    const cityAlternation = CITY_AIRPORT_ENTRIES.map((e) => escapeRegExp(e.term)).join('|');
    const routePhraseRegex = new RegExp(
      `\\b(${cityAlternation})\\b\\s*(?:→|->|-|\\bto\\b)\\s*\\b(${cityAlternation})\\b`,
      'i'
    );
    const cityRouteMatch = routePhraseRegex.exec(text);
    if (cityRouteMatch) {
      const orig = resolveAirportByCodeOrName(cityRouteMatch[1]);
      const dest = resolveAirportByCodeOrName(cityRouteMatch[2]);
      if (orig && dest && orig.iata !== dest.iata) {
        result.originAirport = orig;
        result.originAirportCode = orig.iata;
        result.destinationAirport = dest;
        result.destinationAirportCode = dest.iata;
      }
    }
  }

  // 10. Currency & Price candidates (scanning strictly masked text so durations/dates/times/flight numbers are excluded)
  const priceText = maskedChars.join('');
  interface CandidateMatch {
    start: number;
    end: number;
    amount: number;
    currency: CurrencyCode;
    rawText: string;
  }
  const foundMatches: CandidateMatch[] = [];

  const priceSpecs: Array<{ currency: CurrencyCode; regex: RegExp }> = [
    // Prefix currency symbol/code with optional matching suffix code (e.g. £685 GBP, ₹48,500 INR)
    {
      currency: 'SGD',
      regex: /(?:S\$|\bSGD)\s*([\d,]+(?:\.\d{1,2})?)(?:\s*(?:SGD)\b)?/gi,
    },
    {
      currency: 'INR',
      regex: /(?:₹|\bINR\b|\bRs\.?)\s*([\d,]+(?:\.\d{1,2})?)(?:\s*(?:INR|Rs\.?|rupees?)\b)?/gi,
    },
    {
      currency: 'USD',
      regex: /(?:\bUSD\b|US\$|(?<!S)\$)\s*([\d,]+(?:\.\d{1,2})?)(?:\s*(?:USD|dollars?|bucks)\b)?/gi,
    },
    {
      currency: 'EUR',
      regex: /(?:€|\bEUR\b)\s*([\d,]+(?:\.\d{1,2})?)(?:\s*(?:EUR|euros?)\b)?/gi,
    },
    {
      currency: 'GBP',
      regex: /(?:£|\bGBP\b)\s*([\d,]+(?:\.\d{1,2})?)(?:\s*(?:GBP|pounds?)\b)?/gi,
    },
    {
      currency: 'AED',
      regex: /\bAED\s*([\d,]+(?:\.\d{1,2})?)(?:\s*(?:AED|dirhams?)\b)?/gi,
    },
    // Suffix currency code/word (e.g. 48500 rs, 580 bucks, 1650 AED)
    {
      currency: 'INR',
      regex: /\b([\d,]+(?:\.\d{1,2})?)\s*(?:₹|\bINR\b|\bRs\.?(?!\w)|\brupees?\b)/gi,
    },
    {
      currency: 'USD',
      regex: /\b([\d,]+(?:\.\d{1,2})?)\s*(?:\bUSD\b|\bbucks\b|\bdollars?\b)/gi,
    },
    {
      currency: 'EUR',
      regex: /\b([\d,]+(?:\.\d{1,2})?)\s*(?:\bEUR\b|\beuros?\b)/gi,
    },
    {
      currency: 'GBP',
      regex: /\b([\d,]+(?:\.\d{1,2})?)\s*(?:\bGBP\b|\bpounds?\b)/gi,
    },
    {
      currency: 'AED',
      regex: /\b([\d,]+(?:\.\d{1,2})?)\s*(?:\bAED\b|\bdirhams?\b)/gi,
    },
    {
      currency: 'SGD',
      regex: /\b([\d,]+(?:\.\d{1,2})?)\s*(?:\bSGD\b)/gi,
    },
  ];

  for (const spec of priceSpecs) {
    for (const m of priceText.matchAll(spec.regex)) {
      if (m.index === undefined) continue;
      const numeric = Number(m[1].replace(/,/g, ''));
      if (!Number.isFinite(numeric) || numeric <= 0) continue;
      foundMatches.push({
        start: m.index,
        end: m.index + m[0].length,
        amount: numeric,
        currency: spec.currency,
        rawText: m[0].trim(),
      });
    }
  }

  // Sort by start position, then longest span first, and filter overlapping spans
  foundMatches.sort((a, b) => a.start - b.start || b.end - b.start - (a.end - a.start));
  const nonOverlapping: CandidateMatch[] = [];
  for (const cand of foundMatches) {
    const overlaps = nonOverlapping.some(
      (kept) => cand.start < kept.end && cand.end > kept.start
    );
    if (!overlaps) {
      nonOverlapping.push(cand);
    }
  }

  // Deduplicate identical (currency + amount)
  const deduped: FareCandidate[] = [];
  const seenFare = new Set<string>();
  for (const cand of nonOverlapping) {
    const key = `${cand.currency}:${cand.amount}`;
    if (!seenFare.has(key)) {
      seenFare.add(key);
      deduped.push({
        amount: cand.amount,
        currency: cand.currency,
        rawText: cand.rawText,
      });
    }
  }

  result.priceCandidates = deduped;

  if (deduped.length === 1) {
    result.currency = deduped[0].currency;
    result.totalPrice = deduped[0].amount;
  } else if (deduped.length > 1) {
    // Do NOT silently select one currency/fare when multiple candidates exist
    const listSummary = deduped.map((c) => `${c.currency} ${c.amount.toLocaleString('en-US')}`).join(' vs ');
    result.ambiguousFields.push({
      key: 'price',
      label: 'Multiple fare currencies/amounts detected',
      reason: `Detected ${listSummary}. Choose which fare to apply before saving.`,
    });
    result.confirmationRequiredFields.push('price');
  }

  // 11. Build structured parser feedback lists (extracted, missing, ambiguous)
  if (result.airline) {
    result.extractedFields.push({
      key: 'airline',
      label: 'Airline',
      value: result.airline,
      confirmed: true,
    });
  } else {
    result.missingFields.push('Airline');
  }

  if (result.flightNumber) {
    result.extractedFields.push({
      key: 'flightNumber',
      label: 'Flight number',
      value: result.flightNumber,
      confirmed: true,
    });
  } else {
    result.missingFields.push('Flight number');
  }

  if (result.originAirportCode && result.destinationAirportCode) {
    result.extractedFields.push({
      key: 'route',
      label: 'Route',
      value: `${result.originAirportCode} → ${result.destinationAirportCode}`,
      confirmed: true,
    });
  } else {
    result.missingFields.push('Origin & destination route');
  }

  if (result.departureDate) {
    result.extractedFields.push({
      key: 'departureDate',
      label: 'Departure date',
      value: result.departureDate,
      confirmed: true,
    });
  } else if (result.dateCandidate?.ambiguousYear) {
    result.extractedFields.push({
      key: 'departureDate',
      label: 'Departure date',
      value: `${result.dateCandidate.rawText} (year needed)`,
      confirmed: false,
    });
  } else {
    result.missingFields.push('Departure date');
  }

  if (result.departureTime) {
    result.extractedFields.push({
      key: 'departureTime',
      label: 'Departure time',
      value: result.departureTime,
      confirmed: true,
    });
  } else {
    result.missingFields.push('Departure time');
  }

  if (result.arrivalTime) {
    result.extractedFields.push({
      key: 'arrivalTime',
      label: 'Arrival time',
      value: result.arrivalTime,
      confirmed: true,
    });
  } else {
    result.missingFields.push('Arrival time');
  }

  if (result.durationMinutes) {
    result.extractedFields.push({
      key: 'duration',
      label: 'Duration',
      value:
        result.durationSource === 'computed_from_times'
          ? `${formatMinutesToDuration(result.durationMinutes)} (estimated from clock times)`
          : formatMinutesToDuration(result.durationMinutes),
      confirmed: result.durationSource === 'explicit',
    });
  } else {
    result.missingFields.push('Duration');
  }

  if (result.stops !== undefined) {
    result.extractedFields.push({
      key: 'stops',
      label: 'Stops',
      value: result.stops === 0 ? 'Non-stop' : `${result.stops} ${result.stops === 1 ? 'stop' : 'stops'}`,
      confirmed: true,
    });
  } else {
    result.missingFields.push('Stops');
  }

  if (result.totalPrice !== undefined && result.currency) {
    result.extractedFields.push({
      key: 'price',
      label: 'Price',
      value: `${result.currency} ${result.totalPrice.toLocaleString('en-US')}`,
      confirmed: true,
    });
  } else if (deduped.length > 1) {
    result.extractedFields.push({
      key: 'price',
      label: 'Price',
      value: `${deduped.length} candidates (${deduped.map((c) => `${c.currency} ${c.amount}`).join(' / ')})`,
      confirmed: false,
    });
  } else {
    result.missingFields.push('Price & currency');
  }

  if (result.baggageAllowance) {
    result.extractedFields.push({
      key: 'baggage',
      label: 'Baggage',
      value: result.baggageAllowance,
      confirmed: true,
    });
  } else {
    result.missingFields.push('Baggage allowance');
  }

  if (result.provider) {
    result.extractedFields.push({
      key: 'provider',
      label: 'Booking provider',
      value: result.provider,
      confirmed: true,
    });
  }

  return result;
}
