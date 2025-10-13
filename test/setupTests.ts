import '@testing-library/jest-dom';
import 'whatwg-fetch';
import { server } from './testServer';

// MSW: start/stop per test file
beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

// silence Konva canvas warnings in JSDOM
HTMLCanvasElement.prototype.getContext = () => ({} as any);

// mock window.alert/confirm for tests that assert them
global.alert = jest.fn() as any;
global.confirm = jest.fn(() => true) as any;

// URL.createObjectURL mock (for blob downloads)
global.URL.createObjectURL = jest.fn(() => 'blob:mock') as any;

// mock Next router (replace/push assertions)
jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: jest.fn(), push: jest.fn() }),
}));
