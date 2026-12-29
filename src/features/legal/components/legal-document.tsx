import type { Route } from 'next';
import { formatDate } from '@/shared/lib/dates';
import { Card } from '@/shared/ui/card';
import { DRAFT_LABEL, DraftNotice } from '@/shared/ui/draft-notice';
import { PageHeader } from '@/shared/ui/page-header';
import { TextLink } from '@/shared/ui/text-link';
import { LEGAL_DOCUMENTS } from '@/shared/domain/consent';
import type { LegalText } from './legal-content';

export function LegalDocument({ id, text }: { id: 'terms' | 'privacy'; text: LegalText }) {
  const { version, date } = LEGAL_DOCUMENTS[id];
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 wrap-break-word hyphens-auto sm:px-6 sm:py-12">
      <PageHeader title={text.title} description={`Versión ${version} · ${formatDate(date)}`} />
      <div className="space-y-6">
        <DraftNotice>
          Este texto es un esquema de lo que cubrirá el documento. Todavía no es el texto legal definitivo.
        </DraftNotice>
        <nav aria-label="Contenido">
          <ul className="flex flex-col items-start">
            {text.sections.map(({ id: section, title }) => (
              <li key={section}>
                <TextLink href={`#${section}` as Route}>{title}</TextLink>
              </li>
            ))}
          </ul>
        </nav>
        <Card title="En pocas palabras">
          <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed">
            {text.summary.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </Card>
        {text.sections.map((section) => (
          <div key={section.id} id={section.id} className="scroll-mt-24">
            <Card title={section.title}>
              <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed">
                {section.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
              {section.pending ? (
                <p className="mt-4 rounded-control bg-accent-soft p-3 text-sm leading-relaxed text-accent-strong">
                  <strong>{DRAFT_LABEL}. Falta:</strong> {section.pending}
                </p>
              ) : null}
            </Card>
          </div>
        ))}
      </div>
    </div>
  );
}
