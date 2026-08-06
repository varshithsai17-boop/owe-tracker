import './globals.css';

export const metadata = {
  title: 'Owes Tracker',
  description: 'Track who owes you money, how much, and why.',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    title: 'Owes',
    statusBarStyle: 'black-translucent',
  },
  formatDetection: { telephone: false },
};

export const viewport = {
  themeColor: '#0b0b12',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <div className="app-shell">{children}</div>
      </body>
    </html>
  );
}
