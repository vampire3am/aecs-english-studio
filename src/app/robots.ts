import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = (process.env.APP_URL || 'https://acs-english-platform.vercel.app').replace(/\/$/, '');
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/learn',
          '/learn/',
          '/account',
          '/admin',
          '/classes',
          '/classes/',
          '/history',
          '/study',
          '/lab',
          '/placement',
          '/recover',
          '/reset',
          '/verify',
          '/api/',
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
