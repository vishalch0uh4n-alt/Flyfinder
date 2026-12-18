import React, { useEffect, useId, useRef, useState } from 'react';
import { MapPin, X } from 'lucide-react';
import { searchAirports } from '../data/airports';
import { Airport } from '../types/flight';

interface AirportAutocompleteProps {
  label: string;
  placeholder: string;
  value: Airport | null;
  onChange: (airport: Airport | null) => void;
  error?: string;
}

export const AirportAutocomplete: React.FC<AirportAutocompleteProps> = ({
  label,
  placeholder,
  value,
  onChange,
  error,
}) => {
  const inputId = useId();
  const listboxId = useId();
  const containerRef = useRef<HTMLDivElement>(null);

  const [inputText, setInputText] = useState(
    value ? `${value.city} (${value.iata})` : ''
  );
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  useEffect(() => {
    setInputText(value ? `${value.city} (${value.iata})` : '');
  }, [value]);

  const activeQuery =
    value && inputText === `${value.city} (${value.iata})` ? '' : inputText;
  const baseSuggestions = searchAirports(activeQuery, 8);
  const trimmedCode = activeQuery.trim().toUpperCase();
  const customAirport: Airport | null =
    /^[A-Z]{3}$/.test(trimmedCode) &&
    !baseSuggestions.some((a) => a.iata.toUpperCase() === trimmedCode)
      ? {
          iata: trimmedCode,
          city: trimmedCode,
          name: 'Custom 3-letter IATA airport code',
          country: 'Custom',
          region: 'Custom',
        }
      : null;
  const suggestions = customAirport
    ? [...baseSuggestions, customAirport]
    : baseSuggestions;

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        if (value) {
          setInputText(`${value.city} (${value.iata})`);
        }
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [value]);

  const selectAirport = (airport: Airport) => {
    onChange(airport);
    setInputText(`${airport.city} (${airport.iata})`);
    setIsOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setIsOpen(true);
      return;
    }
    if (!isOpen) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) => Math.min(prev + 1, suggestions.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter' && suggestions[highlightedIndex]) {
      e.preventDefault();
      selectAirport(suggestions[highlightedIndex]);
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <label
        htmlFor={inputId}
        className="block text-xs font-semibold text-slate-700 mb-1.5"
      >
        {label}
      </label>
      <div className="relative">
        <MapPin
          className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
        <input
          id={inputId}
          type="text"
          role="combobox"
          aria-expanded={isOpen}
          aria-controls={listboxId}
          aria-autocomplete="list"
          value={inputText}
          placeholder={placeholder}
          onFocus={() => {
            setIsOpen(true);
            setHighlightedIndex(0);
          }}
          onChange={(e) => {
            const next = e.target.value;
            setInputText(next);
            setIsOpen(true);
            setHighlightedIndex(0);
            if (!next.trim()) {
              onChange(null);
            }
          }}
          onKeyDown={handleKeyDown}
          className={`w-full h-11 pl-9 pr-9 rounded-lg border text-sm bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F2547] transition-colors ${
            error ? 'border-red-500' : 'border-slate-300 hover:border-slate-400'
          }`}
        />
        {inputText && (
          <button
            type="button"
            aria-label={`Clear ${label}`}
            onClick={() => {
              setInputText('');
              onChange(null);
              setIsOpen(true);
            }}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F2547]"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
      </div>
      {error && (
        <p className="mt-1 text-xs text-red-600" role="alert">
          {error}
        </p>
      )}

      {isOpen && (
        <ul
          id={listboxId}
          role="listbox"
          aria-label={`${label} suggestions`}
          className="absolute z-30 left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-lg shadow-lg max-h-72 overflow-y-auto divide-y divide-slate-100"
        >
          {suggestions.length === 0 ? (
            <li className="px-3.5 py-2.5 text-xs text-slate-500">
              No matching airport found. Try a city name or enter any 3-letter IATA code (e.g. IXC).
            </li>
          ) : (
            suggestions.map((airport, idx) => {
              const isHighlighted = idx === highlightedIndex;
              return (
                <li key={airport.iata} role="option" aria-selected={isHighlighted}>
                  <button
                    type="button"
                    onClick={() => selectAirport(airport)}
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors ${
                      isHighlighted ? 'bg-slate-100' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 truncate">
                        {airport.country === 'Custom'
                          ? `Use IATA code "${airport.iata}"`
                          : `${airport.city}, ${airport.country}`}
                      </div>
                      <div className="text-xs text-slate-500 truncate">
                        {airport.name}
                      </div>
                    </div>
                    <span className="font-mono-tabular text-xs font-semibold text-[#0F2547] shrink-0">
                      {airport.iata}
                    </span>
                  </button>
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
};
