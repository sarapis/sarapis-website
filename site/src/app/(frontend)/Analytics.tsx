import Script from 'next/script'

/**
 * Google Analytics 4, on the public site only (this layout doesn't wrap /admin).
 *
 * Off unless the image is built with NEXT_PUBLIC_GA_ID (a "G-…" measurement ID; it is
 * public, so a build arg, like NEXT_PUBLIC_SERVER_URL). Visitors who send Global Privacy
 * Control or Do Not Track are never counted, and Google signals / ad personalization are
 * off, so GA collects no cross-site advertising data for us.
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
  if (n.globalPrivacyControl || n.doNotTrack === '1' || w.doNotTrack === '1') return;
  w.dataLayer = w.dataLayer || [];
  function gtag() { w.dataLayer.push(arguments); }
  w.gtag = gtag;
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
