import type { Route } from 'next';
import Image from 'next/image';
import Link from 'next/link';

interface LogoProps {
  href: Route;
  isInverse?: boolean;
}

export const Logo = ({ href, isInverse = false }: LogoProps) => (
  <Link href={href} className="inline-flex min-h-11 items-center">
    <Image
      src={isInverse ? '/brand/logo-inverse.svg' : '/brand/logo.svg'}
      alt="YUNTOX, ir al inicio"
      width={132}
      height={25}
      unoptimized
      loading="eager"
    />
  </Link>
);
