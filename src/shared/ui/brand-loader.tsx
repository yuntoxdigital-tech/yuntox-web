import Image from 'next/image';

export const BrandLoader = ({ message }: { message: string }) => (
  <div role="status" className="flex flex-col items-center gap-6 px-6 text-center">
    <span className="relative grid size-28 place-items-center">
      <span
        aria-hidden
        className="absolute inset-0 animate-spin rounded-full border-4 border-violet border-t-accent"
      />
      <Image src="/brand/mark.svg" alt="" width={64} height={64} unoptimized loading="eager" />
    </span>
    <span className="text-lg font-bold text-navy">{message}</span>
  </div>
);
