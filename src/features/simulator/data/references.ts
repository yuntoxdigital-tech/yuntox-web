export type ReferenceTopic = 'legal' | 'market';

interface Reference {
  readonly source: string;
  readonly title: string;
  readonly summary: string;
  readonly url: string;
  readonly checkedOn: string;
}

export interface MarketReference extends Omit<Reference, 'url'> {
  /** Only an official source is linked. */
  readonly url?: string;
  /** Yearly figure as the source publishes it. */
  readonly rate: string;
  readonly compare?: { readonly label: string; readonly url: string };
}

interface ReferenceCollection<Item> {
  readonly title: string;
  readonly introduction: string;
  /** Legal notices, always visible. */
  readonly notices: readonly string[];
  readonly items: readonly Item[];
}

/** Static content. */
export const REFERENCES: {
  readonly legal: ReferenceCollection<Reference>;
  readonly market: ReferenceCollection<MarketReference>;
} = {
  legal: {
    title: 'Referencias legales',
    introduction:
      'Antes de acordar intereses y cargos por atraso, conoce lo que dicen la ley y la Suprema Corte sobre los intereses excesivos (usura).',
    notices: [
      'Esta información es solo de consulta y no es asesoría legal. Si tienes dudas sobre los intereses de tu acuerdo, consulta a un abogado.',
      'YUNTOX no presta dinero ni es una entidad financiera.',
    ],
    items: [
      {
        source: 'Ley General de Títulos y Operaciones de Crédito',
        title: 'Artículo 174, LGTOC',
        summary: 'Cómo se calculan los intereses moratorios de un pagaré, se hayan pactado o no.',
        url: 'https://www.diputados.gob.mx/LeyesBiblio/pdf/LGTOC.pdf',
        checkedOn: '2026-12-18',
      },
      {
        source: 'SCJN',
        title: 'Prohibición de usura también en intereses moratorios',
        summary: 'La prohibición de cobrar intereses excesivos aplica también a los cargos por atraso.',
        url: 'https://www.internet2.scjn.gob.mx/red2/comunicados/comunicado.asp?id=5924',
        checkedOn: '2026-12-29',
      },
      {
        source: 'SCJN',
        title: 'Parámetros para evaluar intereses excesivos',
        summary: 'Criterios que usan los jueces para decidir si un interés es usurario.',
        url: 'https://sjf2.scjn.gob.mx/detalle/tesis/2008693',
        checkedOn: '2026-12-18',
      },
    ],
  },
  market: {
    title: 'Referencias del mercado',
    introduction:
      'Estas fuentes usan metodologías distintas: no son directamente comparables con la equivalencia del simulador ni con el CAT.',
    notices: [
      'Estas cifras son solo de referencia. Las condiciones de tu acuerdo se definen entre las partes.',
    ],
    items: [
      {
        source: 'Banco de México · ene–feb 2026',
        title: 'Tarjetas de crédito',
        rate: '22.82% y 51.34%',
        summary:
          'Tasa efectiva promedio ponderada: todos los clientes y clientes no totaleros sin promociones. Son grupos distintos, no un rango de ofertas.',
        url: 'https://www.banxico.org.mx/SieInternet/consultarDirectorioInternetAction.do?accion=consultarCuadro&idCuadro=CF840&locale=es',
        compare: { label: 'Compara en CONDUSEF', url: 'https://tarjetas.condusef.gob.mx/comparativo.php' },
        checkedOn: '2026-12-18',
      },
      {
        source: 'Banco de México · mar 2025–feb 2026',
        title: 'Préstamos personales',
        rate: '41.0%',
        summary:
          'Promedio ponderado. Los percentiles 5 y 95 del saldo se ubicaron en 22.5% y 64.5%; no son límites de precio.',
        url: 'https://www.banxico.org.mx/publicaciones-y-prensa/rib-creditos-personales/%7B37673162-E08E-A3AA-39F3-1A68702AF683%7D.pdf',
        checkedOn: '2026-12-18',
      },
      {
        source: 'Prestadero',
        title: 'Entre personas (plataformas)',
        rate: '10.9%–30.9%',
        summary:
          'Anunciado por una plataforma, sujeto a evaluación. No es un rango general del mercado ni una recomendación.',
        // The figure is the platform's, so it is offered to compare, not as its source.
        compare: {
          label: 'Consultar Banxico',
          url: 'https://www.banxico.org.mx/publicaciones-y-prensa/rib-creditos-personales/%7B37673162-E08E-A3AA-39F3-1A68702AF683%7D.pdf',
        },
        checkedOn: '2026-12-18',
      },
    ],
  },
};
