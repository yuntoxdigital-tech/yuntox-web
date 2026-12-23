import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'YUNTOX',
    short_name: 'YUNTOX',
    lang: 'es-MX',
    start_url: '/home',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#100b68',
    icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }],
  };
}
