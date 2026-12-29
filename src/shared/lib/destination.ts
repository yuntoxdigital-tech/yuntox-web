import { ROUTES } from '../config/routes';
import { toInternalPath } from './internal-path';

/** The page asked for with `?next=`, only when it belongs to this site. */
export const readDestination = (next: string | string[] | undefined): string =>
  toInternalPath(typeof next === 'string' ? next : null, ROUTES.home);
