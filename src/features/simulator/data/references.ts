export type ReferenceTopic = 'legal' | 'market';

interface Reference {
  readonly source: string;
  readonly title: string;
  readonly summary: string;
  readonly url: string;
}

interface ReferenceCollection {
  readonly title: string;
  readonly introduction: string;
  readonly closing: string;
  readonly items: readonly Reference[];
}

export const REFERENCES_CHECKED_ON = '2026-12-18';

/** Static content for the prototype. The CMS planned in HU-062 should replace it. */
export const REFERENCES: Readonly<Record<ReferenceTopic, ReferenceCollection>> = {
  legal: {
    title: 'Referencias legales',
    introduction: 'Conoce las fuentes legales sobre intereses pactados y cargos por atraso.',
    closing:
      'Información de consulta, no asesoría legal. Si tienes dudas sobre tu acuerdo, consulta a un abogado.',
    items: [
      {
        source: 'Cámara de Diputados · LGTOC',
        title: 'Artículo 174',
        summary:
          'Establece cómo se determina el interés moratorio en los pagarés cuando existe un pacto y cuando no lo hay.',
        url: 'https://www.diputados.gob.mx/LeyesBiblio/pdf/LGTOC.pdf',
      },
      {
        source: 'Suprema Corte de Justicia de la Nación',
        title: 'Intereses ordinarios y moratorios',
        summary:
          'La prohibición de usura alcanza ambos tipos de intereses pactados en un pagaré. Jurisprudencia 1a./J. 54/2016.',
        url: 'https://bj.scjn.gob.mx/documento/tesis/2013076',
      },
      {
        source: 'Semanario Judicial de la Federación',
        title: 'Evaluación de intereses excesivos',
        summary:
          'Los tribunales consideran las circunstancias del caso al examinar si los intereses son excesivos. Registro 2008693.',
        url: 'https://sjf2.scjn.gob.mx/detalle/tesis/2008693',
      },
    ],
  },
  market: {
    title: 'Referencias del mercado',
    introduction:
      'Usan metodologías distintas: no son directamente comparables con la equivalencia del simulador ni con el CAT.',
    closing: 'Son únicamente referencias. Las condiciones de tu acuerdo se definen entre las partes.',
    items: [
      {
        source: 'Banco de México · ene–feb 2026',
        title: 'Tarjetas de crédito',
        summary:
          'Tasa efectiva promedio ponderada: 22.82% para todos los clientes; 51.34% para clientes no totaleros sin promociones. Son grupos distintos, no un rango de ofertas.',
        url: 'https://www.banxico.org.mx/SieInternet/consultarDirectorioInternetAction.do?accion=consultarCuadro&idCuadro=CF840&locale=es',
      },
      {
        source: 'Banco de México · mar 2025–feb 2026',
        title: 'Créditos personales',
        summary:
          'Tasa promedio ponderada: 41.0%. Los percentiles 5 y 95 del saldo se ubicaron en 22.5% y 64.5%; no son límites de precio.',
        url: 'https://www.banxico.org.mx/publicaciones-y-prensa/rib-creditos-personales/%7B37673162-E08E-A3AA-39F3-1A68702AF683%7D.pdf',
      },
      {
        source: 'Prestadero',
        title: 'Financiamiento entre personas',
        summary:
          'Ejemplo de una plataforma: 10.9%–30.9% anual anunciado, sujeto a evaluación. No es un rango general del mercado ni una recomendación.',
        url: 'https://prestadero.com/calculadora-credito',
      },
      {
        source: 'CONDUSEF',
        title: 'Compara créditos y costos',
        summary: 'Consulta tasas, comisiones, CAT y total a pagar en el simulador oficial.',
        url: 'https://phpapps.condusef.gob.mx/condusef_personalnomina/index.php',
      },
    ],
  },
};
