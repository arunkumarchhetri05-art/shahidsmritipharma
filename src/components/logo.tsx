/* eslint-disable @next/next/no-img-element */

export function CompanyLogo({ logoUrl }: { logoUrl?: string }) {
  const src = logoUrl && logoUrl.trim() !== '' ? logoUrl : '/logo.png';
  return (
    <img
      src={src}
      alt="Shahid Smriti Ayurveda Hospital Logo"
      className="rounded-lg object-contain w-full h-full"
      style={{ display: 'block', width: '100%', height: '100%', objectFit: 'contain' }}
    />
  );
}
