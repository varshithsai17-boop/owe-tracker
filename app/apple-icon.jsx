import { ImageResponse } from 'next/og';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(160deg, #2ee6a0, #0f9d6e)',
          color: '#04241a',
          fontSize: 120,
          fontWeight: 800,
        }}
      >
        ₹
      </div>
    ),
    { ...size }
  );
}
