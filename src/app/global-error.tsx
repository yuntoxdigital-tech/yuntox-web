'use client';

import './globals.css';
import { ErrorScreen, type ErrorScreenProps } from '@/shared/ui/error-screen';

/** Last resort: replaces the root layout when the layout itself fails. */
const GlobalError = (props: ErrorScreenProps) => (
  <html lang="es-MX">
    <body>
      <title>Algo salió mal · YUNTOX</title>
      <main id="content" className="px-4">
        <ErrorScreen {...props} />
      </main>
    </body>
  </html>
);

export default GlobalError;
