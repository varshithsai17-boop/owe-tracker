import './globals.css';
import { ToastProvider } from '@/app/components/Toast';
import AutoRefresh from '@/app/components/AutoRefresh';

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
  themeColor: '#000000',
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
        <ToastProvider>
          <AutoRefresh />
          <div className="app-shell">{children}</div>
        </ToastProvider>
      </body>
    </html>
  );
}
