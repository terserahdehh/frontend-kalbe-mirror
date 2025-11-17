'use client';

import { useState, forwardRef, ChangeEvent, KeyboardEvent, useEffect } from 'react';
import { Search } from 'lucide-react';
import { cn } from '../lib/utils';

interface SearchInputProps {
  placeholder?: string;
  value?: string;
  onChange?: (value: string) => void;
  onSearch?: (value: string) => void;
  className?: string;
  disabled?: boolean;
  'data-testid'?: string;
}

export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(
  (
    {
      placeholder = 'Cari Apa',
      value = '',
      onChange,
      onSearch,
      className,
      disabled = false,
      'data-testid': testId,
    },
    ref
  ) => {
    const [internalValue, setInternalValue] = useState(value);

    // Keep internal state in sync when `value` prop changes (controlled usage)
    useEffect(() => {
      setInternalValue(value);
    }, [value]);

    const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
      const newValue = e.target.value;
      setInternalValue(newValue);
      onChange?.(newValue);
    };

    const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') {
        onSearch?.(internalValue);
      }
    };

    return (
      <div
        className={cn(
          'flex items-center gap-2 px-4 py-2 rounded-lg border border-green-600 bg-white w-full max-w-md',
          disabled && 'opacity-50 cursor-not-allowed',
          className
        )}
        data-testid={testId}
      >
        <Search className="w-5 h-5 text-green-600 flex-shrink-0" />
        <input
          ref={ref}
          type="text"
          placeholder={placeholder}
          value={internalValue}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          className="flex-1 bg-transparent outline-none text-gray-900 placeholder:text-gray-500"
          aria-label="Search input"
        />
      </div>
    );
  }
);

SearchInput.displayName = 'SearchInput';
