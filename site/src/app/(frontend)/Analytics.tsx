import Script from 'next/script'

import { getServerSideURL } from '@/utilities/getURL'

/**
 * Google Analytics 4, on the public site only (this layout doesn't wrap /admin).
 *
 * Off unless the image is built with NEXT_PUBLIC_GA_ID (a "G-…" measurement ID; it is
 * public, so a build arg, like NEXT_PUBLIC_SERVER_URL). Visitors who send Global Privacy
 * Control or Do Not Track are never counted, and Google signals / ad personalization are
 * off, so GA collects no cross-site advertising data for us.
 * Advertising consent is refused too: without that, GA also reports to doubleclick.net.
 * Counts only on the site's own address (NEXT_PUBLIC_SERVER_URL): the same container also
 * answers on next.sarapis.org, whose visits are ours.
 *
 * ⚠ GA reports the full page address. /donate/thanks?session_id=… shows the donor's email
 * to whoever opens it, so the id is taken out of the address before GA loads.
 */
const GA_ID = process.env.NEXT_PUBLIC_GA_ID || ''

/** Also decides what /privacy says about analytics, so the page is true either way. */
export const ANALYTICS_ON = /^G-[A-Z0-9]{4,}$/.test(GA_ID)

export function Analytics() {
  if (!ANALYTICS_ON) return null
  return (
    <Script id="ga4" strategy="afterInteractive">
      {`(function () {
  var n = navigator, w = window;
  if (location.host !== '${new URL(getServerSideURL()).host}') return;
  if (n.globalPrivacyControl || n.doNotTrack === '1' || w.doNotTrack === '1') return;
  if (/[?&]session_id=/.test(location.search)) history.replaceState(history.state, '', location.pathname);
  w.dataLayer = w.dataLayer || [];
  function gtag() { w.dataLayer.push(arguments); }
  w.gtag = gtag;
  gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  gtag('js', new Date());
  gtag('config', '${GA_ID}', { allow_google_signals: false, allow_ad_personalization_signals: false });
  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtag/js?id=${GA_ID}';
  document.head.appendChild(s);
})();`}
    </Script>
  )
}
