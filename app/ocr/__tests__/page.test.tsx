import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Page from '../page';
import { useRouter } from 'next/navigation';

// helper: wait for initial auth check to pass
async function waitAuth() {
  await waitFor(() => {
    // navbar visible means the app mounted
    expect(screen.getByText(/K-SCAN/i)).toBeInTheDocument();
  });
}

describe('OCR page (app/ocr/page.tsx)', () => {
  test('auth guard: unauthenticated -> banner + redirect', async () => {
    const { server } = await import('../../../test/testServer');
    const { http, HttpResponse } = await import('msw');

    // make the protected endpoint return 401 for this test
    server.use(
      http.get('/api/authentication/protected-endpoint/', () =>
        new HttpResponse(JSON.stringify({ error: 'unauthorized' }), { status: 401 })
      )
    );

    render(<Page />);
    expect(await screen.findByText(/Authentication credentials were not provided/i)).toBeInTheDocument();

    const router = useRouter() as any;
    await waitFor(() => {
      expect(router.replace).toHaveBeenCalledWith('/authentication/login');
    });
  });

  test('upload PDF -> shows extracted JSON and work area', async () => {
    render(<Page />);
    await waitAuth();

    const input = screen.getByLabelText(/berkas baru/i) as HTMLInputElement;
    const file = new File(['%PDF-1.4'], 'doc.pdf', { type: 'application/pdf' });

    await userEvent.upload(input, file);

    // JSON printed
    expect(await screen.findByText(/Hasil Ekstraksi/i)).toBeInTheDocument();
    expect(screen.getByText(/Waktu proses:/i)).toBeInTheDocument();
    // Work area title visible
    expect(await screen.findByText(/Annotate PDF/i)).toBeInTheDocument();
  });

  test('CSV export downloads a csv file', async () => {
    render(<Page />);
    await waitAuth();

    // seed "visible" panel by simulating an OCR upload as above
    const input = screen.getByLabelText(/berkas baru/i) as HTMLInputElement;
    await userEvent.upload(input, new File(['%PDF-1.4'], 'doc.pdf', { type: 'application/pdf' }));

    // click Export CSV
    const btn = await screen.findByRole('button', { name: /Ekspor CSV/i });
    await userEvent.click(btn);

    // it should set disabled briefly and re-enable
    expect(btn).toBeDisabled();
    await waitFor(() => expect(btn).not.toBeDisabled());
  });

  test('JSON editor -> Save to Document PATCH', async () => {
    render(<Page />);
    await waitAuth();

    const input = screen.getByLabelText(/berkas baru/i) as HTMLInputElement;
    await userEvent.upload(input, new File(['%PDF-1.4'], 'doc.pdf', { type: 'application/pdf' }));

    const textarea = await screen.findByPlaceholderText(/structured JSON/i);
    await userEvent.clear(textarea);
    await userEvent.type(textarea, '{"foo":"bar"}');

    const saveBtn = screen.getByRole('button', { name: /Simpan ke Document/i });
    await userEvent.click(saveBtn);

    // feedback text “Tersimpan ✓” appears
    expect(await screen.findByText(/Tersimpan/i)).toBeInTheDocument();
  });

  test('toolbar buttons are visible (Pan, Pen, Rect) and clickable', async () => {
    render(<Page />);
    await waitAuth();

    const input = screen.getByLabelText(/berkas baru/i) as HTMLInputElement;
    await userEvent.upload(input, new File(['%PDF-1.4'], 'doc.pdf', { type: 'application/pdf' }));

    expect(await screen.findByRole('button', { name: 'Pan' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Pen' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Rect' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Pen' }));
    await userEvent.click(screen.getByRole('button', { name: 'Rect' }));
  });

  test('save shape without drawing -> alerts user', async () => {
    render(<Page />);
    await waitAuth();

    const input = screen.getByLabelText(/berkas baru/i) as HTMLInputElement;
    await userEvent.upload(input, new File(['%PDF-1.4'], 'doc.pdf', { type: 'application/pdf' }));

    const save = await screen.findByRole('button', { name: /Simpan Bentuk/i });
    await userEvent.click(save);
    expect(global.alert).toHaveBeenCalled(); // "Gambar sesuatu terlebih dahulu."
  });
});
