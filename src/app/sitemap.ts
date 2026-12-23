import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';

export default function sitemap(): MetadataRoute.Sitemap {
  return [ROUTES.landing, ROUTES.simulator, ROUTES.register].map((path) => ({ url: `${SITE_URL}${path}` }));
}
