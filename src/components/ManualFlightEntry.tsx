import React, { useEffect, useId, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, ClipboardPaste, HelpCircle, Plus, X } from 'lucide-react';
import {
  Airport,
  CurrencyCode,
  FlightOffer,
  PriceAccuracyStatus,
  SearchQuery,
  TripDirection,
} from '../types/flight';
import { buildManualFlightOffer, ManualFieldErrorKey } from '../utils/manualEntry';
import {
  computeDurationFromTimes,
  FareCandidate,
  formatMinutesToDuration,
  parseCopiedFlightText,
  ParsedFlightDraft,
} from '../utils/flightParser';
import { AirportAutocomplete } from './AirportAutocomplete';

interface ManualFlightEntryProps {
  query: SearchQuery;
  existingFlights?: FlightOffer[];
  preselectedProvider?: string;
  isModal?: boolean;
  onCloseModal?: () => void;
  onAddFlight: (offer: FlightOffer) => void;
  onLoadReferenceSample: () => void;
}

export const ManualFlightEntry: React.FC<ManualFlightEntryProps> = ({
  query,
  existingFlights = [],
  preselectedProvider,
  isModal = false,
  onCloseModal,
  onAddFlight,
  onLoadReferenceSample,
}) => {
  const pasteId = useId();
  const pasteRef = useRef<HTMLTextAreaElement>(null);
  const submittingRef = useRef(false);

  const [rawPaste, setRawPaste] = useState('');
  const [parsedResult, setParsedResult] = useState<ParsedFlightDraft | null>(null);
  const [parseFeedback, setParseFeedback] = useState<string | null>(null);
  const [priceConfirmed, setPriceConfirmed] = useState(true);
  const [dateConfirmed, setDateConfirmed] = useState(true);

  const [airline, setAirline] = useState('');
  const [flightNumber, setFlightNumber] = useState('');
  const [originAirport, setOriginAirport] = useState<Airport | null>(query.origin);
  const [destinationAirport, setDestinationAirport] = useState<Airport | null>(query.destination);
  const [departureDate, setDepartureDate] = useState(query.departureDate || '');
  const [arrivalDate, setArrivalDate] = useState('');
  const [tripDirection, setTripDirection] = useState<TripDirection>(
    query.tripType === 'one_way' ? 'one-way' : 'outbound'
  );
  const [departureTime, setDepartureTime] = useState('');
  const [arrivalTime, setArrivalTime] = useState('');
  const [durationText, setDurationText] = useState('');
  const [stops, setStops] = useState('-1');
  const [layoverNote, setLayoverNote] = useState('');
  const [totalPrice, setTotalPrice] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>(query.budgetCurrency || 'INR');
  const [fareScope, setFareScope] = useState<'per_passenger' | 'total_passengers'>('per_passenger');
  const [baggageAllowance, setBaggageAllowance] = useState('');
  const [provider, setProvider] = useState(preselectedProvider || 'Google Flights');
  const [bookingUrl, setBookingUrl] = useState('');
  const [accuracyStatus, setAccuracyStatus] = useState<PriceAccuracyStatus>('manual');
  const [notes, setNotes] = useState('');

  const [fieldErrors, setFieldErrors] = useState<Partial<Record<ManualFieldErrorKey, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const searchPaxCount = Math.max(1, query.adults + query.children);

  useEffect(() => {
    if (preselectedProvider) {
      setProvider(preselectedProvider);
    }
  }, [preselectedProvider]);

  useEffect(() => {
    setCurrency(query.budgetCurrency || 'INR');
  }, [query.budgetCurrency]);

  useEffect(() => {
    if (!parsedResult) {
      setOriginAirport(query.origin);
      setDestinationAirport(query.destination);
      setDepartureDate(query.departureDate || '');
      setTripDirection(query.tripType === 'one_way' ? 'one-way' : 'outbound');
    }
  }, [query.origin, query.destination, query.departureDate, query.tripType, parsedResult]);

  useEffect(() => {
    if (isModal) {
      pasteRef.current?.focus({ preventScroll: true });
    }
  }, [isModal]);

  const clearFieldError = (key: ManualFieldErrorKey) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleCancel = () => {
    setFormError(null);
    setFieldErrors({});
    setSuccessMsg(null);
    setParseFeedback(null);
    onCloseModal?.();
  };

  const handleAutoExtract = () => {
    setFormError(null);
    setFieldErrors({});
    setSuccessMsg(null);
    if (!rawPaste.trim()) {
      setParsedResult(null);
      setParseFeedback(
        'Paste a flight snippet copied from Google Flights, Skyscanner, MakeMyTrip, or an airline site first.'
      );
      return;
    }

    const parsed = parseCopiedFlightText(rawPaste);
    setParsedResult(parsed);

    setAirline(parsed.airline || '');
    setFlightNumber(parsed.flightNumber || '');

    if (parsed.originAirport) {
      setOriginAirport(parsed.originAirport);
    }
    if (parsed.destinationAirport) {
      setDestinationAirport(parsed.destinationAirport);
    }

    if (parsed.departureDate) {
      setDepartureDate(parsed.departureDate);
      setDateConfirmed(true);
    } else if (parsed.dateCandidate?.ambiguousYear) {
      setDepartureDate('');
      setDateConfirmed(false);
    } else {
      setDateConfirmed(true);
    }

    setDepartureTime(parsed.departureTime || '');
    setArrivalTime(parsed.arrivalTime || '');
    setDurationText(parsed.durationMinutes ? formatMinutesToDuration(parsed.durationMinutes) : '');
    setStops(parsed.stops !== undefined ? String(parsed.stops) : '-1');

    if (parsed.priceCandidates.length === 1 && parsed.totalPrice && parsed.currency) {
      setTotalPrice(String(parsed.totalPrice));
      setCurrency(parsed.currency);
      setPriceConfirmed(true);
    } else if (parsed.priceCandidates.length > 1) {
      setTotalPrice('');
      setPriceConfirmed(false);
    } else {
      setTotalPrice('');
      setPriceConfirmed(true);
    }

    setBaggageAllowance(parsed.baggageAllowance || '');
    if (parsed.provider) {
      setProvider(parsed.provider);
    }

    const count = parsed.extractedFields.length;
    if (parsed.confirmationRequiredFields.length > 0) {
      setParseFeedback(
        `Extracted ${count} items, but confirmation is needed for ${parsed.confirmationRequiredFields
          .map((f) => (f === 'departureDate' ? 'departure date year' : 'multiple fare candidates'))
          .join(' and ')}.`
      );
    } else {
      setParseFeedback(
        count > 0
          ? `Extracted ${count} field${count === 1 ? '' : 's'} into the form below. Review or fill in any missing details before saving.`
          : 'No structured flight patterns recognized. Please fill in the fields below directly.'
      );
    }
  };

  const handleSelectFareCandidate = (candidate: FareCandidate) => {
    setCurrency(candidate.currency);
    setTotalPrice(String(candidate.amount));
    setPriceConfirmed(true);
    clearFieldError('totalPrice');
    setFormError(null);
  };

  const handleConfirmDateIso = (iso: string) => {
    setDepartureDate(iso);
    setDateConfirmed(true);
    clearFieldError('departureDate');
    setFormError(null);
  };

  const handleTimeBlur = () => {
    const mins = computeDurationFromTimes(departureTime, arrivalTime);
    if (mins && !durationText.trim()) {
      setDurationText(formatMinutesToDuration(mins));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return;

    setFormError(null);
    setSuccessMsg(null);

    const preErrors: Partial<Record<ManualFieldErrorKey, string>> = {};
    if (parsedResult && parsedResult.priceCandidates.length > 1 && !priceConfirmed) {
      preErrors.totalPrice =
        'Multiple fares were detected in Quick Paste. Select one of the detected fare candidates or enter your confirmed price.';
    }
    if (parsedResult?.dateCandidate?.ambiguousYear && !dateConfirmed && !departureDate.trim()) {
      preErrors.departureDate = `Confirm the travel year for "${parsedResult.dateCandidate.rawText}" before saving.`;
    }
    if (Object.keys(preErrors).length > 0) {
      setFieldErrors(preErrors);
      setFormError(Object.values(preErrors)[0] || null);
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      const result = buildManualFlightOffer(
        {
          airline,
          flightNumber,
          originAirport,
          destinationAirport,
          departureDate,
          arrivalDate,
          tripDirection,
          departureTime,
          arrivalTime,
          durationText,
          stops,
          layoverNote,
          totalPrice,
          currency,
          farePassengersCount: fareScope === 'per_passenger' ? 1 : searchPaxCount,
          baggageAllowance,
          provider,
          bookingUrl,
          accuracyStatus,
          notes,
        },
        query,
        existingFlights
      );

      if (!result.ok) {
        setFieldErrors(result.fieldErrors);
        setFormError(result.error);
        return;
      }

      const offer = result.offer;
      onAddFlight(offer);
      setFieldErrors({});
      setSuccessMsg(
        `Added ${offer.airline} (${offer.originAirportCode} → ${offer.destinationAirportCode}, ${offer.departureDate}) to your comparison list.`
      );

      setAirline('');
      setFlightNumber('');
      setArrivalDate('');
      setDepartureTime('');
      setArrivalTime('');
      setDurationText('');
      setStops('-1');
      setTotalPrice('');
      setBaggageAllowance('');
      setLayoverNote('');
      setBookingUrl('');
      setNotes('');
      setRawPaste('');
      setParsedResult(null);
      setParseFeedback(null);
      setPriceConfirmed(true);
      setDateConfirmed(true);
      if (isModal) {
        onCloseModal?.();
      }
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <section
      id={isModal ? 'manual-entry-dialog' : 'manual-entry'}
      aria-labelledby="manual-entry-heading"
      className={`scroll-mt-20 bg-white rounded-xl border border-slate-200 p-5 sm:p-6 ${
        isModal ? 'shadow-2xl max-h-[calc(100dvh-1.5rem)] sm:max-h-[90vh] overflow-y-auto' : ''
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-slate-100">
        <div className="min-w-0 flex-1">
          <h2 id="manual-entry-heading" className="text-lg font-bold text-slate-900">
            Manual Flight Entry &amp; Quick Paste
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Paste flight details copied from any booking portal or enter route, date, and fare details manually.
          </p>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              onLoadReferenceSample();
              if (isModal) onCloseModal?.();
            }}
            className="h-9 px-3.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors whitespace-nowrap shrink-0"
          >
            Load Sample Reference Set (Estimated)
          </button>
          {isModal && (
            <button
              type="button"
              onClick={handleCancel}
              aria-label="Close Add Flight dialog"
              className="h-9 w-9 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-600 hover:text-slate-900 inline-flex items-center justify-center transition-colors shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Quick Paste Box */}
      <div className="mt-5 p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-3">
        <div>
          <label htmlFor={pasteId} className="block text-xs font-semibold text-slate-800 mb-1.5">
            Quick Paste flight text (e.g. &ldquo;British Airways BA-117 DEL-LHR 2027-03-15 14:30 18:45 9h 15m Non-stop £685 GBP 23kg Google Flights&rdquo;)
          </label>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <textarea
              ref={pasteRef}
              id={pasteId}
              rows={2}
              value={rawPaste}
              onChange={(e) => setRawPaste(e.target.value)}
              placeholder="Paste flight text or natural message from Google Flights, Skyscanner, Kayak, MakeMyTrip, or ixigo..."
              className="flex-1 px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F2547]"
            />
            <button
              type="button"
              onClick={handleAutoExtract}
              className="h-10 sm:h-auto px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <ClipboardPaste className="w-4 h-4" aria-hidden="true" />
              <span>Extract Details</span>
            </button>
          </div>
        </div>

        {parseFeedback && (
          <div
            role="status"
            className={`rounded-lg border px-3 py-2 text-xs flex items-start gap-2 ${
              parsedResult && parsedResult.confirmationRequiredFields.length > 0
                ? 'border-amber-200 bg-amber-50 text-amber-900'
                : 'border-emerald-200 bg-emerald-50 text-emerald-900'
            }`}
          >
            {parsedResult && parsedResult.confirmationRequiredFields.length > 0 ? (
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <span>{parseFeedback}</span>
          </div>
        )}

        {parsedResult && (
          <div className="space-y-2.5 text-xs">
            {/* Multiple Fare Candidates Confirmation */}
            {parsedResult.priceCandidates.length > 1 && (
              <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 space-y-2">
                <div className="font-semibold text-amber-950 flex items-center gap-1.5">
                  <HelpCircle className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
                  <span>
                    Multiple fare candidates detected — choose which price should be saved:
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {parsedResult.priceCandidates.map((cand) => {
                    const isSelected =
                      priceConfirmed &&
                      currency === cand.currency &&
                      Number(totalPrice) === cand.amount;
                    return (
                      <button
                        key={`${cand.currency}-${cand.amount}`}
                        type="button"
                        onClick={() => handleSelectFareCandidate(cand)}
                        className={`h-8 px-3 rounded-lg border text-xs font-semibold transition-colors ${
                          isSelected
                            ? 'bg-[#0F2547] text-white border-[#0F2547]'
                            : 'bg-white text-slate-800 border-amber-300 hover:bg-amber-100'
                        }`}
                      >
                        Use {cand.currency} {cand.amount.toLocaleString('en-US')} ({cand.rawText})
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Ambiguous Year Date Confirmation */}
            {parsedResult.dateCandidate?.ambiguousYear && (
              <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 space-y-2">
                <div className="font-semibold text-amber-950 flex items-center gap-1.5">
                  <HelpCircle className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
                  <span>
                    Date &ldquo;{parsedResult.dateCandidate.rawText}&rdquo; does not include a year — confirm travel date:
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {parsedResult.dateCandidate.suggestedDates.map((iso) => {
                    const active = dateConfirmed && departureDate === iso;
                    return (
                      <button
                        key={iso}
                        type="button"
                        onClick={() => handleConfirmDateIso(iso)}
                        className={`h-8 px-3 rounded-lg border font-mono-tabular text-xs font-semibold transition-colors ${
                          active
                            ? 'bg-[#0F2547] text-white border-[#0F2547]'
                            : 'bg-white text-slate-800 border-amber-300 hover:bg-amber-100'
                        }`}
                      >
                        Confirm {iso}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Extracted vs Missing Summary */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                <div className="font-semibold text-slate-700 mb-1">
                  Extracted fields ({parsedResult.extractedFields.length})
                </div>
                {parsedResult.extractedFields.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {parsedResult.extractedFields.map((item) => {
                      const isConfirmedNow =
                        item.key === 'price'
                          ? priceConfirmed && Boolean(totalPrice)
                          : item.key === 'departureDate'
                            ? dateConfirmed && Boolean(departureDate)
                            : item.confirmed;
                      return (
                        <span
                          key={item.key}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] ${
                            isConfirmedNow
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              : 'border-amber-200 bg-amber-50 text-amber-800'
                          }`}
                        >
                          <strong>{item.label}:</strong> {item.value}
                          {!isConfirmedNow && ' (Confirm)'}
                        </span>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-slate-500">None detected.</p>
                )}
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-2.5">
                <div className="font-semibold text-slate-700 mb-1">
                  Missing or unconfirmed ({parsedResult.missingFields.length})
                </div>
                {parsedResult.missingFields.length > 0 ? (
                  <p className="text-slate-600">{parsedResult.missingFields.join(' · ')}</p>
                ) : (
                  <p className="text-emerald-700">All core flight details detected.</p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Structured Form */}
      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-5">
        {/* Flight Details */}
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
            Flight Details
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label htmlFor="manual-airline" className="block text-xs font-semibold text-slate-700 mb-1">
                Airline name *
              </label>
              <input
                id="manual-airline"
                type="text"
                value={airline}
                onChange={(e) => {
                  setAirline(e.target.value);
                  clearFieldError('airline');
                }}
                placeholder="e.g. Air India"
                aria-invalid={Boolean(fieldErrors.airline)}
                className={`w-full h-11 px-3 rounded-lg border text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F2547] ${
                  fieldErrors.airline ? 'border-red-500' : 'border-slate-300'
                }`}
              />
              {fieldErrors.airline && (
                <p className="mt-1 text-xs text-red-600" role="alert">
                  {fieldErrors.airline}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="manual-fn" className="block text-xs font-semibold text-slate-700 mb-1">
                Flight number
              </label>
              <input
                id="manual-fn"
                type="text"
                value={flightNumber}
                onChange={(e) => setFlightNumber(e.target.value)}
                placeholder="e.g. AI-161"
                className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm font-mono-tabular text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F2547]"
              />
            </div>

            <div>
              <AirportAutocomplete
                label="Origin airport *"
                placeholder="City or IATA (e.g. DEL)"
                value={originAirport}
                onChange={(airport) => {
                  setOriginAirport(airport);
                  clearFieldError('originAirport');
                  clearFieldError('destinationAirport');
                }}
                error={fieldErrors.originAirport}
              />
            </div>

            <div>
              <AirportAutocomplete
                label="Destination airport *"
                placeholder="City or IATA (e.g. LHR)"
                value={destinationAirport}
                onChange={(airport) => {
                  setDestinationAirport(airport);
                  clearFieldError('destinationAirport');
                }}
                error={fieldErrors.destinationAirport}
              />
            </div>

            <div>
              <label htmlFor="manual-dep-date" className="block text-xs font-semibold text-slate-700 mb-1">
                Departure date *{' '}
                {parsedResult?.dateCandidate?.ambiguousYear && !dateConfirmed && (
                  <span className="text-amber-700 font-normal">(confirm year)</span>
                )}
              </label>
              <input
                id="manual-dep-date"
                type="date"
                value={departureDate}
                onChange={(e) => {
                  setDepartureDate(e.target.value);
                  setDateConfirmed(true);
                  clearFieldError('departureDate');
                  clearFieldError('arrivalDate');
                }}
                aria-invalid={Boolean(fieldErrors.departureDate)}
                className={`w-full h-10 px-3 rounded-lg border text-sm font-mono-tabular text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F2547] ${
                  fieldErrors.departureDate
                    ? 'border-red-500'
                    : parsedResult?.dateCandidate?.ambiguousYear && !dateConfirmed
                      ? 'border-amber-400 bg-amber-50/40'
                      : 'border-slate-300'
                }`}
              />
              {fieldErrors.departureDate && (
                <p className="mt-1 text-xs text-red-600" role="alert">
                  {fieldErrors.departureDate}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="manual-arr-date" className="block text-xs font-semibold text-slate-700 mb-1">
                Arrival date (optional)
              </label>
              <input
                id="manual-arr-date"
                type="date"
                min={departureDate || undefined}
                value={arrivalDate}
                onChange={(e) => {
                  setArrivalDate(e.target.value);
                  clearFieldError('arrivalDate');
                }}
                aria-invalid={Boolean(fieldErrors.arrivalDate)}
                className={`w-full h-10 px-3 rounded-lg border text-sm font-mono-tabular text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F2547] ${
                  fieldErrors.arrivalDate ? 'border-red-500' : 'border-slate-300'
                }`}
              />
              {fieldErrors.arrivalDate && (
                <p className="mt-1 text-xs text-red-600" role="alert">
                  {fieldErrors.arrivalDate}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="manual-direction" className="block text-xs font-semibold text-slate-700 mb-1">
                Trip leg / direction
              </label>
              <select
                id="manual-direction"
                value={tripDirection}
                onChange={(e) => setTripDirection(e.target.value as TripDirection)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F2547]"
              >
                <option value="outbound">Outbound</option>
                <option value="return">Return</option>
                <option value="one-way">One-way</option>
                <option value="unknown">Unspecified</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="manual-dep" className="block text-xs font-semibold text-slate-700 mb-1">
                  Departure time
                </label>
                <input
                  id="manual-dep"
                  type="time"
                  value={departureTime}
                  onChange={(e) => setDepartureTime(e.target.value)}
                  onBlur={handleTimeBlur}
                  className="w-full h-10 px-2 rounded-lg border border-slate-300 text-xs sm:text-[13px] font-mono-tabular text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F2547]"
                />
              </div>
              <div>
                <label htmlFor="manual-arr" className="block text-xs font-semibold text-slate-700 mb-1">
                  Arrival time
                </label>
                <input
                  id="manual-arr"
                  type="time"
                  value={arrivalTime}
                  onChange={(e) => setArrivalTime(e.target.value)}
                  onBlur={handleTimeBlur}
                  className="w-full h-10 px-2 rounded-lg border border-slate-300 text-xs sm:text-[13px] font-mono-tabular text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F2547]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="manual-dur" className="block text-xs font-semibold text-slate-700 mb-1">
                Duration
              </label>
              <input
                id="manual-dur"
                type="text"
                value={durationText}
                onChange={(e) => {
                  setDurationText(e.target.value);
                  clearFieldError('durationText');
                }}
                placeholder="e.g. 9h 40m"
                aria-invalid={Boolean(fieldErrors.durationText)}
                className={`w-full h-10 px-2.5 rounded-lg border text-sm font-mono-tabular text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F2547] ${
                  fieldErrors.durationText ? 'border-red-500' : 'border-slate-300'
                }`}
              />
              {fieldErrors.durationText && (
                <p className="mt-1 text-xs text-red-600" role="alert">
                  {fieldErrors.durationText}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="manual-stops" className="block text-xs font-semibold text-slate-700 mb-1">
                Stops
              </label>
              <select
                id="manual-stops"
                value={stops}
                onChange={(e) => setStops(e.target.value)}
                className="w-full h-10 px-2.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F2547]"
              >
                <option value="-1">Not specified</option>
                <option value="0">Non-stop</option>
                <option value="1">1 stop</option>
                <option value="2">2 stops</option>
                <option value="3">3+ stops</option>
              </select>
            </div>
          </div>
        </div>

        {/* Fare Details */}
        <div className="pt-4 border-t border-slate-100">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
            Fare Details
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label htmlFor="manual-price" className="block text-xs font-semibold text-slate-700 mb-1">
                {fareScope === 'per_passenger'
                  ? 'Total price for 1 passenger *'
                  : `Total price (${searchPaxCount} pax) *`}
                {parsedResult && parsedResult.priceCandidates.length > 1 && !priceConfirmed && (
                  <span className="text-amber-700 font-normal"> (confirm fare)</span>
                )}
              </label>
              <div className="flex gap-2">
                <label htmlFor="manual-currency" className="sr-only">Currency</label>
                <select
                  id="manual-currency"
                  value={currency}
                  onChange={(e) => {
                    setCurrency(e.target.value as CurrencyCode);
                    setPriceConfirmed(true);
                    clearFieldError('totalPrice');
                  }}
                  className="h-10 px-2 rounded-lg border border-slate-300 bg-white text-xs font-mono-tabular font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0F2547]"
                >
                  <option value="INR">INR</option>
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                  <option value="AED">AED</option>
                  <option value="SGD">SGD</option>
                </select>
                <input
                  id="manual-price"
                  type="number"
                  min={1}
                  step="any"
                  value={totalPrice}
                  onChange={(e) => {
                    setTotalPrice(e.target.value);
                    setPriceConfirmed(true);
                    clearFieldError('totalPrice');
                  }}
                  placeholder="e.g. 48500"
                  aria-invalid={Boolean(fieldErrors.totalPrice)}
                  className={`w-full h-10 px-3 rounded-lg border text-sm font-mono-tabular text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F2547] ${
                    fieldErrors.totalPrice
                      ? 'border-red-500'
                      : parsedResult && parsedResult.priceCandidates.length > 1 && !priceConfirmed
                        ? 'border-amber-400 bg-amber-50/40'
                        : 'border-slate-300'
                  }`}
                />
              </div>
              {searchPaxCount > 1 && (
                <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-500">
                  <button
                    type="button"
                    onClick={() =>
                      setFareScope((s) =>
                        s === 'per_passenger' ? 'total_passengers' : 'per_passenger'
                      )
                    }
                    className="underline hover:text-[#0F2547]"
                  >
                    {fareScope === 'per_passenger'
                      ? `Quoted for all ${searchPaxCount} search pax? Switch`
                      : 'Quoted per 1 passenger? Switch'}
                  </button>
                </div>
              )}
              {fieldErrors.totalPrice && (
                <p className="mt-1 text-xs text-red-600" role="alert">
                  {fieldErrors.totalPrice}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="manual-baggage" className="block text-xs font-semibold text-slate-700 mb-1">
                Baggage allowance
              </label>
              <input
                id="manual-baggage"
                type="text"
                value={baggageAllowance}
                onChange={(e) => setBaggageAllowance(e.target.value)}
                placeholder="e.g. 23kg check-in + 7kg cabin"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F2547]"
              />
            </div>

            <div>
              <label htmlFor="manual-provider" className="block text-xs font-semibold text-slate-700 mb-1">
                Booking provider
              </label>
              <input
                id="manual-provider"
                type="text"
                value={provider}
                onChange={(e) => setProvider(e.target.value)}
                placeholder="Google Flights, Skyscanner..."
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F2547]"
              />
            </div>

            <div>
              <label htmlFor="manual-accuracy" className="block text-xs font-semibold text-slate-700 mb-1">
                Price source label
              </label>
              <select
                id="manual-accuracy"
                value={accuracyStatus}
                onChange={(e) => setAccuracyStatus(e.target.value as PriceAccuracyStatus)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F2547]"
              >
                <option value="manual">Manually entered</option>
                <option value="estimated">Estimated</option>
                <option value="unverified">Unverified</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="manual-url" className="block text-xs font-semibold text-slate-700 mb-1">
                Booking URL (optional — falls back to provider route search)
              </label>
              <input
                id="manual-url"
                type="url"
                value={bookingUrl}
                onChange={(e) => {
                  setBookingUrl(e.target.value);
                  clearFieldError('bookingUrl');
                }}
                placeholder="https://..."
                aria-invalid={Boolean(fieldErrors.bookingUrl)}
                className={`w-full h-10 px-3 rounded-lg border text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F2547] ${
                  fieldErrors.bookingUrl ? 'border-red-500' : 'border-slate-300'
                }`}
              />
              {fieldErrors.bookingUrl && (
                <p className="mt-1 text-xs text-red-600" role="alert">
                  {fieldErrors.bookingUrl}
                </p>
              )}
            </div>

            <div className="sm:col-span-2 flex flex-col sm:flex-row items-stretch sm:items-end gap-3">
              <div className="flex-1">
                <label htmlFor="manual-layover" className="block text-xs font-semibold text-slate-700 mb-1">
                  Layover and fare notes
                </label>
                <input
                  id="manual-layover"
                  type="text"
                  value={layoverNote}
                  onChange={(e) => setLayoverNote(e.target.value)}
                  placeholder="e.g. 2h 15m layover in DXB · Refundable"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F2547]"
                />
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2.5 shrink-0">
                {isModal && (
                  <button
                    type="button"
                    onClick={handleCancel}
                    className="h-10 px-4 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="h-10 px-5 rounded-lg bg-[#0F2547] hover:bg-[#173566] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>{isSubmitting ? 'Saving...' : 'Add to Comparison'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </form>

      {formError && (
        <p className="mt-3 text-xs font-medium text-red-600" role="alert">
          {formError}
        </p>
      )}
      {successMsg && (
        <p className="mt-3 text-xs font-medium text-emerald-700" role="status">
          {successMsg}
        </p>
      )}
    </section>
  );
};
