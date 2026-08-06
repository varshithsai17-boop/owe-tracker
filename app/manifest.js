export default function manifest() {
  return {
    name: 'Owes Tracker',
    short_name: 'Owes',
    description: 'Track who owes you money, how much, and why.',
    start_url: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#0b0b12',
    theme_color: '#0b0b12',
    icons: [
      { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
      { src: '/apple-icon', sizes: '180x180', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
