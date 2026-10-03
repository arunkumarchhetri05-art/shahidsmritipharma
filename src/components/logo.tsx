import Image from 'next/image';

const StaticLogo = () => (
  <div className="relative h-full w-full flex items-center justify-center">
    <Image
      src="/logo.png"
      alt="Shahid Smriti Ayurveda Hospital Logo"
      width={120}
      height={120}
      className="h-full w-full object-contain"
      priority
    />
  </div>
);

export function CompanyLogo({ logoUrl }: { logoUrl?: string }) {
  const src = logoUrl && logoUrl.trim() !== '' ? logoUrl : '/logo.png';
  return (
    <div className="relative h-full w-full">
      <Image 
        src={src} 
        alt="Shahid Smriti Ayurveda Hospital Logo" 
        fill 
        className="rounded-lg object-contain"
        sizes="(max-width: 768px) 100vw, 300px"
        priority
      />
    </div>
  );
}
