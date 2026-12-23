import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/shared/config/env';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/api/', '/home', '/agreements', '/documents', '/profile'],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
