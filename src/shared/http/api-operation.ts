import { IS_DEMO } from '@/shared/config/env';

/** Texts of an operation that calls the YUNTOX API. In the demo it runs in the browser, so there is no wait. */
export const apiOperation = (loadingMessage: string, successMessage?: string) =>
  IS_DEMO ? {} : { loadingMessage, ...(successMessage ? { successMessage } : {}) };
