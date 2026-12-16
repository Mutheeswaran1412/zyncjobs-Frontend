import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { SEO_MAP } from '../config/pageSeo';

const BASE = 'https://www.zyncjobs.com';
const initialPathname = typeof window === 'undefined' ? '' : window.location.pathname;

const SEOHead = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    // The initial HTML carries noindex for direct requests to app-only URLs.
    // Remove that initial directive when the SPA moves to a different route.
    if (pathname !== initialPathname) {
      document.head.querySelector('meta[name="robots"][data-app-only]')?.remove();
    }
    if (pathname.startsWith('/jobs/') || pathname === '/job-detail') return;
    let seo = SEO_MAP[pathname] || SEO_MAP['/'];

    // Fix /dashboard title based on actual user type
    if (pathname === '/dashboard') {
      try {
        const stored = localStorage.getItem('user');
        const userType = stored ? (JSON.parse(stored).userType || JSON.parse(stored).role || JSON.parse(stored).type) : '';
        if (userType === 'candidate' || userType === 'jobseeker') {
          seo = { title: 'Candidate Dashboard | Manage Your Profile on ZyncJobs', description: 'View and manage your profile, applications, interviews, and job recommendations from your ZyncJobs candidate dashboard.' };
        }
      } catch { /* use default */ }
    }
    const canonical = `${BASE}${pathname}` || BASE;

    // Title
    document.title = seo.title;

    // Description
    let desc = document.querySelector('meta[name="description"]') as HTMLMetaElement | null;
    if (!desc) { desc = document.createElement('meta'); desc.setAttribute('name', 'description'); document.head.appendChild(desc); }
    desc.setAttribute('content', seo.description);

    // Canonical
    let link = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!link) { link = document.createElement('link'); link.setAttribute('rel', 'canonical'); document.head.appendChild(link); }
    link.setAttribute('href', canonical);

    // OG
    let ogUrl = document.querySelector('meta[property="og:url"]') as HTMLMetaElement | null;
    if (!ogUrl) { ogUrl = document.createElement('meta'); ogUrl.setAttribute('property', 'og:url'); document.head.appendChild(ogUrl); }
    ogUrl.setAttribute('content', canonical);

    let ogTitle = document.querySelector('meta[property="og:title"]') as HTMLMetaElement | null;
    if (!ogTitle) { ogTitle = document.createElement('meta'); ogTitle.setAttribute('property', 'og:title'); document.head.appendChild(ogTitle); }
    ogTitle.setAttribute('content', seo.title);

    let ogDesc = document.querySelector('meta[property="og:description"]') as HTMLMetaElement | null;
    if (!ogDesc) { ogDesc = document.createElement('meta'); ogDesc.setAttribute('property', 'og:description'); document.head.appendChild(ogDesc); }
    ogDesc.setAttribute('content', seo.description);
  }, [pathname]);

  return null;
};

export default SEOHead;
