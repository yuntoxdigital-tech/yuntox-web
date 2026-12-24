import { BrandLoader } from './brand-loader';

/** Covers the screen while a page reads its data. It waits an instant, so fast pages do not flash. */
export const PageLoader = () => (
  <div className="fixed inset-0 z-50 grid animate-appear place-items-center bg-white">
    <BrandLoader message="Cargando…" />
  </div>
);
