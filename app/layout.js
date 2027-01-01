import Link from 'next/link';
import RegisterSW from '../components/RegisterSW';
import './globals.css';

export const metadata = {
  title: 'OfferProof — check an internship offer before you pay',
  description:
    'OfferProof reads an internship offer, checks the company, website and recruiter, and shows what was verified, what looks wrong and what it could not check.',
  manifest: '/manifest.webmanifest',
  icons: { icon: '/icons/icon-192.png', apple: '/icons/apple-touch-icon.png' },
  applicationName: 'OfferProof',
};

export const viewport = {
  themeColor: '#ffffff',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <header className="site-header">
          <div className="shell header-inner">
            <Link href="/" className="brand">
              <span className="wordmark">OfferProof</span>
              <span className="tag">beta</span>
            </Link>
            <nav className="nav">
              <Link href="/">Check an offer</Link>
              <Link href="/cases">Case log</Link>
              <Link href="/how-it-works">How it works</Link>
            </nav>
          </div>
        </header>
        <main>{children}</main>
        <footer className="site-footer">
          <div className="shell footer-inner">
            <span>OfferProof reports evidence, never a verdict. A clean report does not prove an offer is genuine.</span>
            <span>OpenVerse ’26 · shubodayam · NIAT</span>
          </div>
        </footer>
        <RegisterSW />
      </body>
    </html>
  );
}
