import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SearchInput } from '../components/search-input';

describe('SearchInput Component', () => {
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
  });

  describe('User Interactions', () => {
    it('should update input value on change', async () => {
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

    it('should call onSearch callback when Enter key is pressed', async () => {
      const user = userEvent.setup();
      const onSearch = jest.fn();
      render(<SearchInput onSearch={onSearch} />);
      const input = screen.getByRole('textbox');

      await user.type(input, 'search term');
      await user.keyboard('{Enter}');
      expect(onSearch).toHaveBeenCalledWith('search term');
    });

    it('should not call onSearch on other key presses', async () => {
      const user = userEvent.setup();
      const onSearch = jest.fn();
      render(<SearchInput onSearch={onSearch} />);
      const input = screen.getByRole('textbox');

      await user.type(input, 'test');
      await user.keyboard('a');
      expect(onSearch).not.toHaveBeenCalled();
    });
  });

  describe('Controlled Component Behavior', () => {
    it('should work as a controlled component', async () => {
      const user = userEvent.setup();
      const { rerender } = render(<SearchInput value="initial" onChange={() => {}} />);
      expect(screen.getByRole('textbox')).toHaveValue('initial');

      rerender(<SearchInput value="updated" onChange={() => {}} />);
      expect(screen.getByRole('textbox')).toHaveValue('updated');
    });

    it('should update when controlled value prop changes', () => {
      const { rerender } = render(<SearchInput value="first" onChange={() => {}} />);
      expect(screen.getByRole('textbox')).toHaveValue('first');

      rerender(<SearchInput value="second" onChange={() => {}} />);
      expect(screen.getByRole('textbox')).toHaveValue('second');
    });
  });

  describe('Disabled State', () => {
    it('should render as disabled when disabled prop is true', () => {
      render(<SearchInput disabled />);
      expect(screen.getByRole('textbox')).toBeDisabled();
    });

    it('should not accept input when disabled', async () => {
      const user = userEvent.setup();
      const onChange = jest.fn();
      render(<SearchInput disabled onChange={onChange} />);
      const input = screen.getByRole('textbox');

      await user.click(input);
      await user.type(input, 'text');
      expect(onChange).not.toHaveBeenCalled();
    });

    it('should apply disabled styles', () => {
      const { container } = render(<SearchInput disabled />);
      expect(container.firstChild).toHaveClass('opacity-50');
    });
  });

  describe('Accessibility', () => {
    it('should have aria-label on input', () => {
      render(<SearchInput />);
      expect(screen.getByRole('textbox')).toHaveAttribute('aria-label', 'Search input');
    });

    it('should be keyboard accessible', async () => {
      const user = userEvent.setup();
      const onSearch = jest.fn();
      render(<SearchInput onSearch={onSearch} />);
      const input = screen.getByRole('textbox');

      await user.tab();
      expect(input).toHaveFocus();

      await user.type(input, 'query{Enter}');
      expect(onSearch).toHaveBeenCalledWith('query');
    });

    it('should support ref forwarding', () => {
      const ref = jest.fn();
      render(<SearchInput ref={ref} />);
      expect(ref).toHaveBeenCalled();
    });
  });

  describe('Styling', () => {
    it('should apply custom className', () => {
      const { container } = render(<SearchInput className="custom-class" />);
      expect(container.firstChild).toHaveClass('custom-class');
    });

    it('should have green border styling', () => {
      const { container } = render(<SearchInput />);
      expect(container.firstChild).toHaveClass('border-green-600');
    });

    it('should have proper layout classes', () => {
      const { container } = render(<SearchInput />);
      expect(container.firstChild).toHaveClass('flex', 'items-center', 'gap-2');
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty input', async () => {
      const user = userEvent.setup();
      const onSearch = jest.fn();
      render(<SearchInput onSearch={onSearch} />);
      const input = screen.getByRole('textbox');

      await user.keyboard('{Enter}');
      expect(onSearch).toHaveBeenCalledWith('');
    });

    it('should handle very long input', async () => {
      const user = userEvent.setup();
      const longText = 'a'.repeat(500);
      render(<SearchInput />);
      const input = screen.getByRole('textbox');

      await user.type(input, longText);
      expect(input).toHaveValue(longText);
    });

    it('should handle special characters', async () => {
      const user = userEvent.setup();
      render(<SearchInput />);
      const input = screen.getByRole('textbox');

      await user.type(input, '!@#$%^&*()');
      expect(input).toHaveValue('!@#$%^&*()');
    });
  });
});
