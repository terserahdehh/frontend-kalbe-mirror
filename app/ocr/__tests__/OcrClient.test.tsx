// app/ocr/__tests__/OcrClient.test.tsx
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import OcrClient from '../OcrClient';
import { server, http, HttpResponse } from '../../../test/testServer';

async function waitAppMounted() {
  await waitFor(() => expect(screen.getByText(/K-SCAN/i)).toBeInTheDocument());
}

describe('OCR client', () => {
  test('upload PDF -> shows extracted JSON and work area', async () => {
    render(<OcrClient />);
    await waitAppMounted();

    const input = screen.getByLabelText(/berkas baru/i) as HTMLInputElement;
    const file = new File(['%PDF-1.4'], 'doc.pdf', { type: 'application/pdf' });
    await userEvent.upload(input, file);

    expect(await screen.findByText(/Hasil Ekstraksi/i)).toBeInTheDocument();
    expect(screen.getByText(/Waktu proses:/i)).toBeInTheDocument();
    expect(await screen.findByText(/Annotate PDF/i)).toBeInTheDocument();
  });

  test('CSV export downloads a csv file', async () => {
    render(<OcrClient />);
    await waitAppMounted();

    const input = screen.getByLabelText(/berkas baru/i) as HTMLInputElement;
    await userEvent.upload(input, new File(['%PDF-1.4'], 'doc.pdf', { type: 'application/pdf' }));

    const btn = await screen.findByRole('button', { name: /Ekspor CSV/i });
    await userEvent.click(btn);
    expect(btn).toBeDisabled();
    await waitFor(() => expect(btn).not.toBeDisabled());
  });

  test('JSON editor -> Save to Document PATCH', async () => {
    render(<OcrClient />);
    await waitAppMounted();

    const input = screen.getByLabelText(/berkas baru/i) as HTMLInputElement;
    await userEvent.upload(input, new File(['%PDF-1.4'], 'doc.pdf', { type: 'application/pdf' }));

    const textarea = await screen.findByPlaceholderText(/structured JSON/i);
    await userEvent.clear(textarea);
    await userEvent.type(textarea, '{"foo":"bar"}');

    const saveBtn = screen.getByRole('button', { name: /Simpan ke Document/i });
    await userEvent.click(saveBtn);

    expect(await screen.findByText(/Tersimpan/i)).toBeInTheDocument();
  });

  test('toolbar buttons are visible and clickable', async () => {
    render(<OcrClient />);
    await waitAppMounted();

    const input = screen.getByLabelText(/berkas baru/i) as HTMLInputElement;
    await userEvent.upload(input, new File(['%PDF-1.4'], 'doc.pdf', { type: 'application/pdf' }));

    expect(await screen.findByRole('button', { name: 'Pan' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Pen' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Rect' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Pen' }));
    await userEvent.click(screen.getByRole('button', { name: 'Rect' }));
  });

  test('save shape without drawing -> alerts user', async () => {
    render(<OcrClient />);
    await waitAppMounted();

    const input = screen.getByLabelText(/berkas baru/i) as HTMLInputElement;
    await userEvent.upload(input, new File(['%PDF-1.4'], 'doc.pdf', { type: 'application/pdf' }));

    const save = await screen.findByRole('button', { name: /Simpan Bentuk/i });
    await userEvent.click(save);
    expect(global.alert).toHaveBeenCalled();
  });

  // Optional: page-level guard behavior if you still want it
  test('auth guard unhappy path banner (optional)', async () => {
    // make protected endpoint 401 for this test
    server.use(
      http.get('/api/authentication/protected-endpoint/', () =>
        new HttpResponse(JSON.stringify({ error: 'unauthorized' }), { status: 401 })
      )
    );

    // You would render the SERVER page here *if* you keep a separate test file for it,
    // but most teams just test the client component.
  });
});
