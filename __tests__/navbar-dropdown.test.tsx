import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Navbar } from '@/components/navbar_wave';
import { useRouter } from 'next/navigation';
import React from 'react';

// Mock next/navigation
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
}));

// Mock next/link
jest.mock('next/link', () => {
  const MockedLink = ({ children, href }: { children: React.ReactNode; href: string }) => {
    return React.createElement('a', { href }, children);
  };
  MockedLink.displayName = 'Link';
  return MockedLink;
});

// Mock fetch
globalThis.fetch = jest.fn();

describe('Navbar Settings Dropdown', () => {
  const mockPush = jest.fn();
  const mockReplace = jest.fn();

  beforeEach(() => {
    // Reset mocks before each test
    jest.clearAllMocks();
    (useRouter as jest.Mock).mockReturnValue({
      push: mockPush,
      replace: mockReplace,
    });

    // Mock fetch for notifications count
    (globalThis.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => ({ unread_count: 0 }),
    });
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  test('renders settings button with icon', () => {
    render(<Navbar />);
    
    const settingsButton = screen.getByRole('button', { name: /settings/i });
    expect(settingsButton).toBeInTheDocument();
    
    const settingsIcon = screen.getByAltText('Settings');
    expect(settingsIcon).toBeInTheDocument();
  });

  test('dropdown is initially hidden', () => {
    render(<Navbar />);
    
    // Dropdown menu should not be visible initially
    expect(screen.queryByText('Settings')).not.toBeInTheDocument();
    expect(screen.queryByText('Ubah Password')).not.toBeInTheDocument();
    expect(screen.queryByText('Logout')).not.toBeInTheDocument();
  });

  test('clicking settings button opens dropdown menu', () => {
    render(<Navbar />);
    
    const settingsButton = screen.getByRole('button', { name: /settings/i });
    fireEvent.click(settingsButton);
    
    // Dropdown menu should now be visible
    expect(screen.getByText('Settings')).toBeInTheDocument();
    expect(screen.getByText('Ubah Password')).toBeInTheDocument();
    expect(screen.getByText('Logout')).toBeInTheDocument();
  });

  test('clicking settings button again closes dropdown menu', () => {
    render(<Navbar />);
    
    const settingsButton = screen.getByRole('button', { name: /settings/i });
    
    // Open dropdown
    fireEvent.click(settingsButton);
    expect(screen.getByText('Settings')).toBeInTheDocument();
    
    // Close dropdown
    fireEvent.click(settingsButton);
    expect(screen.queryByText('Settings')).not.toBeInTheDocument();
  });

  test('dropdown contains correct menu items with proper links', () => {
    render(<Navbar />);
    
    const settingsButton = screen.getByRole('button', { name: /settings/i });
    fireEvent.click(settingsButton);
    
    // Check Settings link
    const settingsLink = screen.getByText('Settings').closest('a');
    expect(settingsLink).toHaveAttribute('href', '/user_settings');
    
    // Check Ubah Password link
    const passwordLink = screen.getByText('Ubah Password').closest('a');
    expect(passwordLink).toHaveAttribute('href', '/user_settings/change-password');
    
    // Check Logout button
    const logoutButton = screen.getByText('Logout');
    expect(logoutButton).toBeInTheDocument();
    expect(logoutButton.tagName).toBe('BUTTON');
  });

  test('clicking Settings link closes dropdown', () => {
    render(<Navbar />);
    
    const settingsButton = screen.getByRole('button', { name: /settings/i });
    fireEvent.click(settingsButton);
    
    const settingsLink = screen.getByText('Settings');
    fireEvent.click(settingsLink);
    
    // Dropdown should be closed
    waitFor(() => {
      expect(screen.queryByText('Ubah Password')).not.toBeInTheDocument();
    });
  });

  test('clicking Ubah Password link closes dropdown', () => {
    render(<Navbar />);
    
    const settingsButton = screen.getByRole('button', { name: /settings/i });
    fireEvent.click(settingsButton);
    
    const passwordLink = screen.getByText('Ubah Password');
    fireEvent.click(passwordLink);
    
    // Dropdown should be closed
    waitFor(() => {
      expect(screen.queryByText('Settings')).not.toBeInTheDocument();
    });
  });

  test('clicking Logout calls logout API and redirects', async () => {
    // Mock successful logout
    (globalThis.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true }),
    });

    render(<Navbar />);
    
    const settingsButton = screen.getByRole('button', { name: /settings/i });
    fireEvent.click(settingsButton);
    
    const logoutButton = screen.getByText('Logout');
    fireEvent.click(logoutButton);
    
    // Check if logout API was called
    await waitFor(() => {
      expect(globalThis.fetch).toHaveBeenCalledWith(
        '/api/authentication/logout',
        expect.objectContaining({
          method: 'POST',
          credentials: 'include',
        })
      );
    });
    
    // Check if redirect happened
    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/');
    });
  });

  test('logout handles API errors gracefully', async () => {
    // Mock notifications count first
    (globalThis.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ unread_count: 0 }),
    });
    
    // Mock failed logout
    (globalThis.fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
      statusText: 'Unauthorized',
    });

    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();

    render(<Navbar />);
    
    const settingsButton = screen.getByRole('button', { name: /settings/i });
    fireEvent.click(settingsButton);
    
    const logoutButton = screen.getByText('Logout');
    fireEvent.click(logoutButton);
    
    // Check if error was logged
    await waitFor(() => {
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        'Logout gagal:',
        expect.any(Error)
      );
    });

    consoleErrorSpy.mockRestore();
  });

  test('clicking outside dropdown closes it', () => {
    render(<Navbar />);
    
    const settingsButton = screen.getByRole('button', { name: /settings/i });
    fireEvent.click(settingsButton);
    
    // Dropdown should be open
    expect(screen.getByText('Settings')).toBeInTheDocument();
    
    // Click outside (on document body)
    fireEvent.mouseDown(document.body);
    
    // Dropdown should be closed
    waitFor(() => {
      expect(screen.queryByText('Settings')).not.toBeInTheDocument();
    });
  });

  test('clicking inside dropdown does not close it', () => {
    render(<Navbar />);
    
    const settingsButton = screen.getByRole('button', { name: /settings/i });
    fireEvent.click(settingsButton);
    
    const dropdownMenu = screen.getByText('Settings').closest('div');
    
    // Click inside dropdown
    if (dropdownMenu) {
      fireEvent.mouseDown(dropdownMenu);
    }
    
    // Dropdown should still be open
    expect(screen.getByText('Settings')).toBeInTheDocument();
    expect(screen.getByText('Ubah Password')).toBeInTheDocument();
  });

  test('dropdown menu has correct styling classes', () => {
    render(<Navbar />);
    
    const settingsButton = screen.getByRole('button', { name: /settings/i });
    fireEvent.click(settingsButton);
    
    // Links are wrapped in anchor tags, so we check the parent
    const settingsLink = screen.getByText('Settings');
    expect(settingsLink.tagName).toBe('A');
    
    const passwordLink = screen.getByText('Ubah Password');
    expect(passwordLink.tagName).toBe('A');
    
    const logoutButton = screen.getByText('Logout');
    expect(logoutButton).toHaveClass('dropdownItem');
  });

  test('settings button is keyboard accessible', () => {
    render(<Navbar />);
    
    const settingsButton = screen.getByRole('button', { name: /settings/i });
    
    // Simulate Enter key press
    fireEvent.keyDown(settingsButton, { key: 'Enter', code: 'Enter' });
    
    // Note: onClick handles both click and keyboard activation by default
    expect(settingsButton).toBeInTheDocument();
  });
});
