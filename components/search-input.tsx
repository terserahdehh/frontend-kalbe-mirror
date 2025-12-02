'use client';

import React, { useState, forwardRef, ChangeEvent, KeyboardEvent, useEffect } from 'react';
import { Search } from 'lucide-react';
import { cn } from '../lib/utils';
import styles from './css/search-input.module.css';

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
          styles.wrapper,
          disabled && styles.disabled,
          className
        )}
        data-testid={testId}
      >
        <Search className={styles.icon} />
        <input
          ref={ref}
          type="text"
          placeholder={placeholder}
          value={internalValue}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          className={styles.input}
          aria-label="Search input"
        />
      </div>
    );
  }
);

SearchInput.displayName = 'SearchInput';
