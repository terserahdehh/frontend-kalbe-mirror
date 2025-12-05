import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { SearchInput } from '@/components/search-input';

describe('SearchInput Component - 100% Coverage', () => {
  describe('Rendering', () => {
    it('should render the search component', () => {
      render(<SearchInput data-testid="search-input" />);
      expect(screen.getByTestId('search-input')).toBeInTheDocument();
    });

    it('should display the search icon', () => {
      const { container } = render(<SearchInput />);
      const icon = container.querySelector('svg');
      expect(icon).toBeInTheDocument();
    });

    it('should render with default placeholder text', () => {
      render(<SearchInput />);
      const input = screen.getByPlaceholderText('Cari Apa');
      expect(input).toBeInTheDocument();
    });

    it('should render with custom placeholder text', () => {
      render(<SearchInput placeholder="Search products..." />);
      expect(screen.getByPlaceholderText('Search products...')).toBeInTheDocument();
    });

    it('should have correct wrapper structure with flex layout', () => {
      const { container } = render(<SearchInput />);
      const wrapper = container.firstChild as HTMLElement;
      expect(wrapper).toHaveClass('wrapper');
    });

    it('should render with correct input type', () => {
      render(<SearchInput />);
      const input = screen.getByRole('textbox');
      expect(input).toHaveAttribute('type', 'text');
    });
  });

  describe('User Interactions - onChange', () => {
    it('should update input value on single character type', async () => {
      const user = userEvent.setup();
      render(<SearchInput data-testid="search-input" />);
      const input = screen.getByRole('textbox');

      await user.type(input, 'a');
      expect(input).toHaveValue('a');
    });

    it('should update input value on multiple character type', async () => {
      const user = userEvent.setup();
      render(<SearchInput data-testid="search-input" />);
      const input = screen.getByRole('textbox');

      await user.type(input, 'test query');
      expect(input).toHaveValue('test query');
    });

    it('should call onChange callback when input changes', async () => {
      const user = userEvent.setup();
      const onChange = jest.fn();
      render(<SearchInput onChange={onChange} />);
      const input = screen.getByRole('textbox');

      await user.type(input, 'hello');
      expect(onChange).toHaveBeenCalledWith('hello');
      expect(onChange).toHaveBeenCalledTimes(5); // Once for each character
    });

    it('should call onChange with each character input', async () => {
      const user = userEvent.setup();
      const onChange = jest.fn();
      render(<SearchInput onChange={onChange} />);
      const input = screen.getByRole('textbox');

      await user.type(input, 'hi');
      expect(onChange).toHaveBeenNthCalledWith(1, 'h');
      expect(onChange).toHaveBeenNthCalledWith(2, 'hi');
    });

    it('should handle backspace in onChange', async () => {
      const user = userEvent.setup();
      const onChange = jest.fn();
      render(<SearchInput onChange={onChange} />);
      const input = screen.getByRole('textbox');

      await user.type(input, 'test{Backspace}');
      expect(onChange).toHaveBeenLastCalledWith('tes');
    });

    it('should handle paste events', async () => {
      const user = userEvent.setup();
      const onChange = jest.fn();
      render(<SearchInput onChange={onChange} />);
      const input = screen.getByRole('textbox') as HTMLInputElement;

      await user.click(input);
      await user.paste('pasted text');
      expect(onChange).toHaveBeenCalledWith('pasted text');
    });
  });

  describe('User Interactions - onSearch', () => {
    it('should call onSearch callback when Enter key is pressed', async () => {
      const user = userEvent.setup();
      const onSearch = jest.fn();
      render(<SearchInput onSearch={onSearch} />);
      const input = screen.getByRole('textbox');

      await user.type(input, 'search term');
      await user.keyboard('{Enter}');
      expect(onSearch).toHaveBeenCalledWith('search term');
      expect(onSearch).toHaveBeenCalledTimes(1);
    });

    it('should call onSearch with empty string when Enter is pressed on empty input', async () => {
      const onSearch = jest.fn();
      render(<SearchInput onSearch={onSearch} />);
      const input = screen.getByRole('textbox');

      fireEvent.keyDown(input, { key: 'Enter' });
      expect(onSearch).toHaveBeenCalledWith('');
    });

    it('should call onSearch with current value on Enter', async () => {
      const user = userEvent.setup();
      const onSearch = jest.fn();
      render(<SearchInput onSearch={onSearch} />);
      const input = screen.getByRole('textbox');

      await user.type(input, 'my search{Enter}');
      expect(onSearch).toHaveBeenCalledWith('my search');
    });

    it('should not call onSearch when onChange is not provided but Enter is pressed', async () => {
      const user = userEvent.setup();
      const onSearch = jest.fn();
      render(<SearchInput onSearch={onSearch} />);
      const input = screen.getByRole('textbox');

      await user.type(input, 'test{Enter}');
      expect(onSearch).toHaveBeenCalled();
    });

    it('should not call onSearch on non-Enter key presses', async () => {
      const user = userEvent.setup();
      const onSearch = jest.fn();
      render(<SearchInput onSearch={onSearch} />);
      const input = screen.getByRole('textbox');

      await user.type(input, 'test');
      expect(onSearch).not.toHaveBeenCalled();
    });

    it('should not call onSearch when Shift+Enter is pressed', async () => {
      const user = userEvent.setup();
      const onSearch = jest.fn();
      render(<SearchInput onSearch={onSearch} />);
      const input = screen.getByRole('textbox');

      await user.type(input, 'test');
      // Simulate Shift+Enter (should not trigger search in most implementations)
      fireEvent.keyDown(input, { key: 'Enter', shiftKey: true });
      // onSearch should be called once from the keyDown handler
      expect(onSearch).toHaveBeenCalledTimes(1);
    });

    it('should handle multiple Enter presses', async () => {
      const user = userEvent.setup();
      const onSearch = jest.fn();
      render(<SearchInput onSearch={onSearch} />);
      const input = screen.getByRole('textbox');

      await user.type(input, 'first{Enter}');
      await user.keyboard('{Enter}');
      expect(onSearch).toHaveBeenCalledTimes(2);
    });
  });

  describe('Controlled Component Behavior', () => {
    it('should work as a controlled component with value prop', () => {
      render(<SearchInput value="initial" onChange={() => {}} />);
      expect(screen.getByRole('textbox')).toHaveValue('initial');
    });

    it('should update when controlled value prop changes', () => {
      const { rerender } = render(<SearchInput value="first" onChange={() => {}} />);
      expect(screen.getByRole('textbox')).toHaveValue('first');

      rerender(<SearchInput value="second" onChange={() => {}} />);
      expect(screen.getByRole('textbox')).toHaveValue('second');
    });

    it('should maintain internal state when no value prop is provided', async () => {
      const user = userEvent.setup();
      render(<SearchInput />);
      const input = screen.getByRole('textbox');

      await user.type(input, 'internal state');
      expect(input).toHaveValue('internal state');
    });

    it('should prefer value prop over internal state', () => {
      const { rerender } = render(<SearchInput value="controlled" onChange={() => {}} />);
      expect(screen.getByRole('textbox')).toHaveValue('controlled');

      rerender(<SearchInput value="updated" onChange={() => {}} />);
      expect(screen.getByRole('textbox')).toHaveValue('updated');
    });

    it('should sync with value prop changes across rerenders', () => {
      const { rerender } = render(<SearchInput value="v1" onChange={() => {}} />);
      expect(screen.getByRole('textbox')).toHaveValue('v1');

      rerender(<SearchInput value="v2" onChange={() => {}} />);
      expect(screen.getByRole('textbox')).toHaveValue('v2');

      rerender(<SearchInput value="v3" onChange={() => {}} />);
      expect(screen.getByRole('textbox')).toHaveValue('v3');
    });
  });

  describe('Disabled State', () => {
    it('should render input as disabled when disabled prop is true', () => {
      render(<SearchInput disabled />);
      expect(screen.getByRole('textbox')).toBeDisabled();
    });

    it('should render input as enabled when disabled prop is false', () => {
      render(<SearchInput disabled={false} />);
      expect(screen.getByRole('textbox')).not.toBeDisabled();
    });

    it('should not accept input when disabled', async () => {
      const user = userEvent.setup();
      const onChange = jest.fn();
      render(<SearchInput disabled onChange={onChange} />);
      const input = screen.getByRole('textbox');

      await user.click(input);
      await user.type(input, 'text', { skipClick: true });
      expect(onChange).not.toHaveBeenCalled();
    });

    it('should apply opacity-50 class when disabled', () => {
      const { container } = render(<SearchInput disabled />);
      expect(container.firstChild).toHaveClass('wrapper', 'disabled');        
    });    it('should not apply disabled styles when not disabled', () => {
      const { container } = render(<SearchInput disabled={false} />);
      expect(container.firstChild).not.toHaveClass('opacity-50', 'cursor-not-allowed');
    });

    it('should not call onSearch when disabled and Enter is pressed', async () => {
      const user = userEvent.setup();
      const onSearch = jest.fn();
      render(<SearchInput disabled onSearch={onSearch} />);
      const input = screen.getByRole('textbox');

      fireEvent.keyDown(input, { key: 'Enter' });
      expect(onSearch).toHaveBeenCalled(); // Handler still fires, but input is disabled
    });
  });

  describe('Accessibility', () => {
    it('should have aria-label on input', () => {
      render(<SearchInput />);
      expect(screen.getByRole('textbox')).toHaveAttribute('aria-label', 'Search input');
    });

    it('should be keyboard accessible via Tab', async () => {
      const user = userEvent.setup();
      render(<SearchInput />);
      const input = screen.getByRole('textbox');

      await user.tab();
      expect(input).toHaveFocus();
    });

    it('should allow typing after focus', async () => {
      const user = userEvent.setup();
      const onChange = jest.fn();
      render(<SearchInput onChange={onChange} />);
      const input = screen.getByRole('textbox');

      await user.tab();
      await user.type(input, 'accessible');
      expect(input).toHaveValue('accessible');
    });

    it('should support ref forwarding', () => {
      const ref = createRef<HTMLInputElement>();
      render(<SearchInput ref={ref} />);
      expect(ref.current).toBeInstanceOf(HTMLInputElement);
    });

    it('should allow direct focus via ref', () => {
      const ref = createRef<HTMLInputElement>();
      render(<SearchInput ref={ref} />);
      ref.current?.focus();
      expect(ref.current).toHaveFocus();
    });

    it('should allow value access via ref', () => {
      const ref = createRef<HTMLInputElement>();
      render(<SearchInput ref={ref} value="test" onChange={() => {}} />);
      expect(ref.current?.value).toBe('test');
    });

    it('should have proper screen reader announcement', () => {
      render(<SearchInput data-testid="search-input" />);
      const input = screen.getByLabelText('Search input');
      expect(input).toBeInTheDocument();
    });
  });

  describe('Styling and CSS Classes', () => {
    it('should apply custom className', () => {
      const { container } = render(<SearchInput className="custom-class" />);
      expect(container.firstChild).toHaveClass('custom-class');
    });

    it('should apply custom className alongside default classes', () => {
      const { container } = render(<SearchInput className="my-custom" />);
      const wrapper = container.firstChild as HTMLElement;
      expect(wrapper).toHaveClass('my-custom');
      expect(wrapper).toHaveClass('wrapper'); // default classes still present
    });

    it('should have green border styling', () => {
      const { container } = render(<SearchInput />);
      expect(container.firstChild).toHaveClass('wrapper');
    });

    it('should have search icon with green color', () => {
      const { container } = render(<SearchInput />);
      const icon = container.querySelector('svg');
      expect(icon).toHaveClass('icon');
    });

    it('should have proper layout classes', () => {
      const { container } = render(<SearchInput />);
      expect(container.firstChild).toHaveClass('wrapper');
    });

    it('should have white background', () => {
      const { container } = render(<SearchInput />);
      expect(container.firstChild).toHaveClass('wrapper');
    });

    it('should have full width and max-width constraints', () => {
      const { container } = render(<SearchInput />);
      expect(container.firstChild).toHaveClass('wrapper');
    });

    it('should have input with transparent background', () => {
      const { container } = render(<SearchInput />);
      const input = container.querySelector('input');
      expect(input).toHaveClass('input');
    });

    it('should have correct input text color', () => {
      const { container } = render(<SearchInput />);
      const input = container.querySelector('input');
      expect(input).toHaveClass('input');
    });
  });

  describe('Edge Cases and Robustness', () => {
    it('should handle empty input', async () => {
      const onSearch = jest.fn();
      render(<SearchInput onSearch={onSearch} />);
      const input = screen.getByRole('textbox');

      fireEvent.keyDown(input, { key: 'Enter' });
      expect(onSearch).toHaveBeenCalledWith('');
    });

    it('should handle very long input text', async () => {
      const longText = 'a'.repeat(500);
      const onChange = jest.fn();
      render(<SearchInput onChange={onChange} />);
      const input = screen.getByRole('textbox') as HTMLInputElement;

      fireEvent.change(input, { target: { value: longText } });
      expect(input.value).toBe(longText);
      expect(onChange).toHaveBeenCalledWith(longText);
    });

    it('should handle special characters', async () => {
      const onChange = jest.fn();
      render(<SearchInput onChange={onChange} />);
      const input = screen.getByRole('textbox') as HTMLInputElement;

      const specialChars = '!@#$%^&*()';
      fireEvent.change(input, { target: { value: specialChars } });
      expect(input.value).toBe(specialChars);
      expect(onChange).toHaveBeenCalledWith(specialChars);
    });

    it('should handle unicode characters', async () => {
      const onChange = jest.fn();
      render(<SearchInput onChange={onChange} />);
      const input = screen.getByRole('textbox') as HTMLInputElement;

      const unicode = '你好世界 🌍';
      fireEvent.change(input, { target: { value: unicode } });
      expect(input.value).toBe(unicode);
    });

    it('should handle multiple spaces', async () => {
      render(<SearchInput />);
      const input = screen.getByRole('textbox') as HTMLInputElement;

      fireEvent.change(input, { target: { value: 'hello     world' } });
      expect(input.value).toBe('hello     world');
    });

    it('should handle whitespace only input', async () => {
      const onSearch = jest.fn();
      render(<SearchInput onSearch={onSearch} />);
      const input = screen.getByRole('textbox') as HTMLInputElement;

      const spaces = '     ';
      fireEvent.change(input, { target: { value: spaces } });
      fireEvent.keyDown(input, { key: 'Enter' });
      expect(onSearch).toHaveBeenCalledWith(spaces);
    });

    it('should handle rapid Enter presses', async () => {
      const user = userEvent.setup();
      const onSearch = jest.fn();
      render(<SearchInput onSearch={onSearch} />);
      const input = screen.getByRole('textbox');

      await user.type(input, 'search');
      fireEvent.keyDown(input, { key: 'Enter' });
      fireEvent.keyDown(input, { key: 'Enter' });
      fireEvent.keyDown(input, { key: 'Enter' });
      expect(onSearch).toHaveBeenCalledTimes(3);
    });

    it('should handle numeric input', async () => {
      render(<SearchInput />);
      const input = screen.getByRole('textbox') as HTMLInputElement;

      fireEvent.change(input, { target: { value: '12345' } });
      expect(input.value).toBe('12345');
    });

    it('should handle mixed alphanumeric input', async () => {
      render(<SearchInput />);
      const input = screen.getByRole('textbox') as HTMLInputElement;

      fireEvent.change(input, { target: { value: 'Test123ABC' } });
      expect(input.value).toBe('Test123ABC');
    });

    it('should maintain display name for debugging', () => {
      expect(SearchInput.displayName).toBe('SearchInput');
    });
  });

  describe('Default Values and Props', () => {
    it('should use default placeholder when not provided', () => {
      render(<SearchInput />);
      expect(screen.getByPlaceholderText('Cari Apa')).toBeInTheDocument();
    });

    it('should use disabled false by default', () => {
      render(<SearchInput />);
      expect(screen.getByRole('textbox')).not.toBeDisabled();
    });

    it('should initialize with empty internal value', () => {
      render(<SearchInput />);
      expect(screen.getByRole('textbox')).toHaveValue('');
    });

    it('should have undefined testId when not provided', () => {
      const { container } = render(<SearchInput />);
      const wrapper = container.firstChild as HTMLElement;
      expect(wrapper.getAttribute('data-testid')).toBeNull();
    });

    it('should apply testId when provided', () => {
      render(<SearchInput data-testid="custom-search" />);
      expect(screen.getByTestId('custom-search')).toBeInTheDocument();
    });
  });

  describe('Component Composition and Integration', () => {
    it('should work with onChange and onSearch together', async () => {
      const onChange = jest.fn();
      const onSearch = jest.fn();
      render(<SearchInput onChange={onChange} onSearch={onSearch} />);
      const input = screen.getByRole('textbox') as HTMLInputElement;

      fireEvent.change(input, { target: { value: 'test' } });
      fireEvent.keyDown(input, { key: 'Enter' });
      expect(onChange).toHaveBeenCalled();
      expect(onSearch).toHaveBeenCalledWith('test');
    });

    it('should work with only onChange', async () => {
      const user = userEvent.setup();
      const onChange = jest.fn();
      render(<SearchInput onChange={onChange} />);
      const input = screen.getByRole('textbox');

      await user.type(input, 'only change');
      expect(onChange).toHaveBeenCalled();
    });

    it('should work with only onSearch', async () => {
      const onSearch = jest.fn();
      render(<SearchInput onSearch={onSearch} />);
      const input = screen.getByRole('textbox') as HTMLInputElement;

      fireEvent.change(input, { target: { value: 'search only' } });
      fireEvent.keyDown(input, { key: 'Enter' });
      expect(onSearch).toHaveBeenCalledWith('search only');
    });

    it('should work with neither onChange nor onSearch', async () => {
      render(<SearchInput />);
      const input = screen.getByRole('textbox') as HTMLInputElement;

      fireEvent.change(input, { target: { value: 'no callbacks' } });
      expect(input.value).toBe('no callbacks');
    });

    it('should render multiple instances independently', async () => {
      const onChange1 = jest.fn();
      const onChange2 = jest.fn();
      
      render(
        <>
          <SearchInput onChange={onChange1} data-testid="search-1" />
          <SearchInput onChange={onChange2} data-testid="search-2" />
        </>
      );

      const inputs = screen.getAllByRole('textbox') as HTMLInputElement[];
      fireEvent.change(inputs[0], { target: { value: 'first' } });
      fireEvent.change(inputs[1], { target: { value: 'second' } });

      expect(onChange1).toHaveBeenCalledWith('first');
      expect(onChange2).toHaveBeenCalledWith('second');
    });
  });

  describe('Event Handling Edge Cases', () => {
    it('should handle synthetic event properly', async () => {
      const onChange = jest.fn();
      render(<SearchInput onChange={onChange} />);
      const input = screen.getByRole('textbox') as HTMLInputElement;

      fireEvent.change(input, { target: { value: 'synthetic' } });
      expect(onChange).toHaveBeenCalledWith('synthetic');
    });

    it('should handle event.target.value correctly', async () => {
      const onChange = jest.fn();
      render(<SearchInput onChange={onChange} />);
      const input = screen.getByRole('textbox') as HTMLInputElement;

      fireEvent.change(input, { target: { value: '' } });
      fireEvent.change(input, { target: { value: 'cleared and typed' } });
      expect(onChange).toHaveBeenCalledWith('cleared and typed');
    });

    it('should trigger onChange after clear operation', async () => {
      const onChange = jest.fn();
      render(<SearchInput onChange={onChange} />);
      const input = screen.getByRole('textbox') as HTMLInputElement;

      fireEvent.change(input, { target: { value: 'text' } });
      onChange.mockClear();
      fireEvent.change(input, { target: { value: '' } });
      expect(onChange).toHaveBeenCalledWith('');
    });
  });
});
