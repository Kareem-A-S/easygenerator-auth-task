import { setupServer } from 'msw/node';
import { handlers } from './handlers';

/** The fake API for all frontend tests (intercepts axios' XHR requests in jsdom). */
export const server = setupServer(...handlers);
