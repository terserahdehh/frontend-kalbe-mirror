import { setupServer } from 'msw/node';
import { http, HttpResponse } from 'msw';

export const handlers = [
  // auth guard
  http.get('/api/authentication/protected-endpoint/', () =>
    HttpResponse.json({ ok: true, user_id: 'user 1', username: 'alice' })
  ),

  // OCR upload (multipart -> returns JSON)
  http.post('*/ocr_test_page/', async () => {
    return HttpResponse.json({
      structured_data: { DEMOGRAPHY: { weight_kg: 50 }, VITAL_SIGNS: { heart_rate: 70 } },
      processing_time: 1.23,
      document_id: 123,
      patient_id: 456,
      pdf_url: '/media/mock.pdf',
    });
  }),

  // annotations
  http.get('*/api/v1/annotations/', () =>
    HttpResponse.json({ results: [] })
  ),
  http.post('*/api/v1/annotations/', async () =>
    HttpResponse.json({ id: 1 }, { status: 201 })
  ),
  http.delete('*/api/v1/annotations/:id/', () =>
    new HttpResponse(null, { status: 204 })
  ),

  // comments
  http.get('*/api/v1/comments/', () => HttpResponse.json({ results: [] })),
  http.post('*/api/v1/comments/', async () =>
    HttpResponse.json({ id: 10 }, { status: 201 })
  ),
  http.delete('*/api/v1/comments/:id/', () =>
    new HttpResponse(null, { status: 204 })
  ),

  // doc PATCH
  http.patch('*/api/v1/documents/:id/', async () =>
    HttpResponse.json({ ok: true })
  ),

  // CSV export
  http.post('/api/csv-export', async () => {
    const blob = new Blob(['col1,col2\nA,B\n'], { type: 'text/csv' });
    return new HttpResponse(blob, {
      status: 200,
      headers: { 'content-type': 'text/csv', 'content-disposition': 'attachment; filename="hasil.csv"' },
    });
  }),

  // media PDF fetch
  http.get('/media/mock.pdf', () =>
    new HttpResponse(new Blob(), { status: 200 })
  ),
];

export const server = setupServer(...handlers);
