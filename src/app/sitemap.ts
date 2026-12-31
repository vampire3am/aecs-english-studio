import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = (process.env.APP_URL || 'https://acs-english-platform.vercel.app').replace(/\/$/, '');
  const routes = [
    '',
    '/pathways',
    '/courses',
    '/exam-preparation',
    '/practice',
    '/grammar',
    '/library',
    '/ai-tutor',
    '/privacy',
    '/login',
    '/register',
  ];
  return routes.map((route) => ({
    url: `${baseUrl}${route}`,
    changeFrequency: route === '' ? 'weekly' : 'monthly',
    priority: route === '' ? 1 : 0.7,
  }));
}
