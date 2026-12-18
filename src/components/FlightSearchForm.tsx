import React, { useId, useState } from 'react';
import { ArrowLeftRight, Calendar, Search, SlidersHorizontal, Users } from 'lucide-react';
import { AIRLINES } from '../data/airports';
import { CurrencyCode, SearchQuery, TravelClass, TripType } from '../types/flight';
import { AirportAutocomplete } from './AirportAutocomplete';

interface FlightSearchFormProps {
  query: SearchQuery;
  onChange: (next: SearchQuery) => void;
  onSearch: (validatedQuery: SearchQuery) => void;
}

export const FlightSearchForm: React.FC<FlightSearchFormProps> = ({
  query,
  onChange,
  onSearch,
}) => {
  const depDateId = useId();
  const retDateId = useId();
  const classId = useId();
  const maxStopsId = useId();
  const budgetId = useId();
  const currencyId = useId();

  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showPaxMenu, setShowPaxMenu] = useState(false);
  const [errors, setErrors] = useState<{
    origin?: string;
    destination?: string;
    departureDate?: string;
    returnDate?: string;
    passengers?: string;
  }>({});

  const updateField = <K extends keyof SearchQuery>(key: K, value: SearchQuery[K]) => {
    onChange({ ...query, [key]: value });
  };

  const handleSwapAirports = () => {
    onChange({
      ...query,
      origin: query.destination,
      destination: query.origin,
    });
  };

  const togglePreferredAirline = (airlineName: string) => {
    const exists = query.preferredAirlines.includes(airlineName);
    const next = exists
      ? query.preferredAirlines.filter((a) => a !== airlineName)
      : [...query.preferredAirlines, airlineName];
    updateField('preferredAirlines', next);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowPaxMenu(false);
    const nextErrors: typeof errors = {};

    if (!query.origin) {
      nextErrors.origin = 'Select a departure city or airport.';
    }
    if (!query.destination) {
      nextErrors.destination = 'Select a destination city or airport.';
    } else if (query.origin && query.destination.iata === query.origin.iata) {
      nextErrors.destination = 'Destination must differ from departure airport.';
    }
    if (!query.departureDate) {
      nextErrors.departureDate = 'Select a departure date.';
    }
    if (query.tripType === 'round_trip') {
      if (!query.returnDate) {
        nextErrors.returnDate = 'Select a return date or switch to One-way.';
      } else if (query.departureDate && query.returnDate < query.departureDate) {
        nextErrors.returnDate = 'Return date must be on or after departure.';
      }
    }
    if (query.infants > query.adults) {
      nextErrors.passengers = 'Infants cannot exceed the number of adults.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    onSearch(query);
  };

  const totalPassengers = query.adults + query.children + query.infants;
  const paxSummary = [
    `${query.adults} ${query.adults === 1 ? 'Adult' : 'Adults'}`,
    query.children > 0 ? `${query.children} ${query.children === 1 ? 'Child' : 'Children'}` : null,
    query.infants > 0 ? `${query.infants} ${query.infants === 1 ? 'Infant' : 'Infants'}` : null,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-xl border border-slate-200 shadow-lg p-5 sm:p-6"
      noValidate
    >
      {/* Top row: Trip type + Travel class + Quick options */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 mb-5 border-b border-slate-100">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg" role="group" aria-label="Trip type">
          {(
            [
              { id: 'round_trip', label: 'Round-trip' },
              { id: 'one_way', label: 'One-way' },
            ] as Array<{ id: TripType; label: string }>
          ).map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => updateField('tripType', option.id)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                query.tripType === option.id
                  ? 'bg-[#0F2547] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <label htmlFor={classId} className="text-xs font-medium text-slate-600 whitespace-nowrap">
              Cabin
            </label>
            <select
              id={classId}
              value={query.travelClass}
              onChange={(e) => updateField('travelClass', e.target.value as TravelClass)}
              className="h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0F2547]"
            >
              <option value="economy">Economy</option>
              <option value="premium_economy">Premium Economy</option>
              <option value="business">Business</option>
              <option value="first">First Class</option>
            </select>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={query.directOnly}
              onChange={(e) => {
                const checked = e.target.checked;
                onChange({
                  ...query,
                  directOnly: checked,
                  maxStops: checked ? '0' : query.maxStops === '0' ? 'any' : query.maxStops,
                });
              }}
              className="w-4 h-4 rounded border-slate-300 text-[#0F2547] focus:ring-[#0F2547]"
            />
            <span>Direct flights only</span>
          </label>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={query.flexibleDates}
              onChange={(e) => updateField('flexibleDates', e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 text-[#0F2547] focus:ring-[#0F2547]"
            />
            <span>Flexible dates (±3 days)</span>
          </label>
        </div>
      </div>

      {/* Main search grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
        {/* Origin + Swap + Destination */}
        <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-2.5 items-end">
          <AirportAutocomplete
            label="From"
            placeholder="City or IATA (e.g. DEL)"
            value={query.origin}
            onChange={(airport) => updateField('origin', airport)}
            error={errors.origin}
          />
          <button
            type="button"
            onClick={handleSwapAirports}
            aria-label="Swap departure and destination airports"
            className="h-11 w-11 mx-auto sm:mx-0 flex items-center justify-center rounded-lg border border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-[#0F2547] transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2547]"
          >
            <ArrowLeftRight className="w-4 h-4" aria-hidden="true" />
          </button>
          <AirportAutocomplete
            label="To"
            placeholder="City or IATA (e.g. LHR)"
            value={query.destination}
            onChange={(airport) => updateField('destination', airport)}
            error={errors.destination}
          />
        </div>

        {/* Dates */}
        <div className="lg:col-span-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor={depDateId} className="block text-xs font-semibold text-slate-700 mb-1.5">
              Departure date
            </label>
            <div className="relative">
              <Calendar
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id={depDateId}
                type="date"
                value={query.departureDate}
                onChange={(e) => updateField('departureDate', e.target.value)}
                className={`w-full h-11 pl-9 pr-3 rounded-lg border text-sm font-mono-tabular bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F2547] ${
                  errors.departureDate ? 'border-red-500' : 'border-slate-300'
                }`}
              />
            </div>
            {errors.departureDate && (
              <p className="mt-1 text-xs text-red-600" role="alert">
                {errors.departureDate}
              </p>
            )}
          </div>

          <div>
            <label htmlFor={retDateId} className="block text-xs font-semibold text-slate-700 mb-1.5">
              Return date
            </label>
            <div className="relative">
              <Calendar
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id={retDateId}
                type="date"
                disabled={query.tripType === 'one_way'}
                min={query.departureDate || undefined}
                value={query.tripType === 'one_way' ? '' : query.returnDate}
                onChange={(e) => updateField('returnDate', e.target.value)}
                className={`w-full h-11 pl-9 pr-3 rounded-lg border text-sm font-mono-tabular focus:outline-none focus:ring-2 focus:ring-[#0F2547] ${
                  query.tripType === 'one_way'
                    ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                    : errors.returnDate
                      ? 'bg-white text-slate-900 border-red-500'
                      : 'bg-white text-slate-900 border-slate-300'
                }`}
              />
            </div>
            {errors.returnDate && (
              <p className="mt-1 text-xs text-red-600" role="alert">
                {errors.returnDate}
              </p>
            )}
          </div>
        </div>

        {/* Passengers Stepper Popover */}
        <div className="lg:col-span-3 relative">
          <span className="block text-xs font-semibold text-slate-700 mb-1.5">
            Passengers ({totalPassengers})
          </span>
          <button
            type="button"
            aria-expanded={showPaxMenu}
            aria-label={`Passengers: ${paxSummary}`}
            onClick={() => setShowPaxMenu((open) => !open)}
            className="w-full h-11 px-3 rounded-lg border border-slate-300 hover:border-slate-400 bg-white text-left text-sm font-medium text-slate-900 flex items-center justify-between gap-2 focus:outline-none focus:ring-2 focus:ring-[#0F2547]"
          >
            <span className="flex items-center gap-2 truncate">
              <Users className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
              <span className="truncate">{paxSummary}</span>
            </span>
            <span className="text-xs text-slate-500 shrink-0">Edit</span>
          </button>

          {showPaxMenu && (
            <div className="absolute right-0 left-0 sm:left-auto sm:w-72 z-30 mt-1.5 bg-white border border-slate-200 rounded-lg shadow-lg p-4 space-y-3">
              {[
                {
                  key: 'adults' as const,
                  label: 'Adults',
                  sub: '12+ years',
                  min: 1,
                  max: 9,
                  val: query.adults,
                },
                {
                  key: 'children' as const,
                  label: 'Children',
                  sub: '2–11 years',
                  min: 0,
                  max: 6,
                  val: query.children,
                },
                {
                  key: 'infants' as const,
                  label: 'Infants',
                  sub: 'Under 2 years',
                  min: 0,
                  max: Math.min(4, query.adults),
                  val: query.infants,
                },
              ].map((row) => (
                <div key={row.key} className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{row.label}</div>
                    <div className="text-xs text-slate-500">{row.sub}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label={`Decrease ${row.label}`}
                      disabled={row.val <= row.min}
                      onClick={() => {
                        const nextVal = Math.max(row.min, row.val - 1);
                        if (row.key === 'adults' && query.infants > nextVal) {
                          onChange({ ...query, adults: nextVal, infants: nextVal });
                        } else {
                          updateField(row.key, nextVal);
                        }
                      }}
                      className="w-8 h-8 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 disabled:opacity-40 font-semibold"
                    >
                      −
                    </button>
                    <span className="w-5 text-center text-sm font-mono-tabular font-semibold text-slate-900">
                      {row.val}
                    </span>
                    <button
                      type="button"
                      aria-label={`Increase ${row.label}`}
                      disabled={row.val >= row.max}
                      onClick={() => updateField(row.key, Math.min(row.max, row.val + 1))}
                      className="w-8 h-8 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 disabled:opacity-40 font-semibold"
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={() => setShowPaxMenu(false)}
                className="w-full h-9 rounded-lg bg-[#0F2547] text-white text-xs font-semibold hover:bg-[#173566]"
              >
                Done
              </button>
            </div>
          )}

          {errors.passengers && (
            <p className="mt-1 text-xs text-red-600" role="alert">
              {errors.passengers}
            </p>
          )}
        </div>
      </div>

      {/* Advanced Preferences Toggle + Primary Search Action */}
      <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => setShowAdvanced((s) => !s)}
          aria-expanded={showAdvanced}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 hover:text-[#0F2547] py-2 px-3 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
        >
          <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
          <span>{showAdvanced ? 'Hide preferences' : 'Budget, stops & preferred airlines'}</span>
        </button>

        <div className="flex items-center gap-3 ml-auto">
          <div className="hidden sm:flex items-center gap-1.5 text-xs text-slate-500">
            <Users className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="tabular-nums">
              {query.adults}A{query.children > 0 ? ` · ${query.children}C` : ''}
              {query.infants > 0 ? ` · ${query.infants}I` : ''}
            </span>
          </div>
          <button
            type="submit"
            className="h-11 px-6 rounded-lg bg-[#0F2547] hover:bg-[#173566] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#0F2547]"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
            <span>Search Flights</span>
          </button>
        </div>
      </div>

      {/* Collapsible Advanced Preferences */}
      {showAdvanced && (
        <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label htmlFor={maxStopsId} className="block text-xs font-semibold text-slate-700 mb-1.5">
              Maximum stops
            </label>
            <select
              id={maxStopsId}
              value={query.maxStops}
              onChange={(e) => {
                const val = e.target.value as SearchQuery['maxStops'];
                onChange({
                  ...query,
                  maxStops: val,
                  directOnly: val === '0',
                });
              }}
              className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F2547]"
            >
              <option value="any">Any number of stops</option>
              <option value="0">Non-stop (0 stops)</option>
              <option value="1">Up to 1 stop</option>
              <option value="2">Up to 2 stops</option>
            </select>
          </div>

          <div>
            <label htmlFor={budgetId} className="block text-xs font-semibold text-slate-700 mb-1.5">
              Maximum total budget
            </label>
            <div className="flex gap-2">
              <label htmlFor={currencyId} className="sr-only">Budget currency</label>
              <select
                id={currencyId}
                value={query.budgetCurrency}
                onChange={(e) => updateField('budgetCurrency', e.target.value as CurrencyCode)}
                className="h-10 px-2.5 rounded-lg border border-slate-300 bg-white text-xs font-mono-tabular font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0F2547]"
              >
                <option value="INR">INR</option>
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
                <option value="AED">AED</option>
                <option value="SGD">SGD</option>
              </select>
              <input
                id={budgetId}
                type="number"
                min={0}
                placeholder="No budget limit"
                value={query.maxBudget}
                onChange={(e) => updateField('maxBudget', e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm font-mono-tabular text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F2547]"
              />
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-1.5">
              Preferred airlines (for official links)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {AIRLINES.slice(0, 8).map((airline) => {
                const active = query.preferredAirlines.includes(airline.name);
                return (
                  <button
                    key={airline.code}
                    type="button"
                    onClick={() => togglePreferredAirline(airline.name)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#0F2547] text-white border-[#0F2547]'
                        : 'bg-white text-slate-700 border-slate-300 hover:border-slate-400'
                    }`}
                  >
                    {airline.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </form>
  );
};
