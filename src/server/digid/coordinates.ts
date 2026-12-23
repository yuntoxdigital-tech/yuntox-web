/** Where a person signs, in points from the top left corner of the page. */
export interface SignaturePlacement {
  signatoryId: number;
  signatoryName: string;
  page: number;
  pageWidth: number;
  pageHeight: number;
  left: number;
  top: number;
}

/** DIGID expects these names, with this inconsistent casing, inside a string. */
export const toCoordinates = (placements: readonly SignaturePlacement[]): string =>
  JSON.stringify(
    placements.map((placement, position) => ({
      x: placement.left,
      y: placement.top,
      firmante: placement.signatoryId,
      nombre: placement.signatoryName,
      pagina: placement.page,
      altoPagina: placement.pageHeight,
      AnchoPagina: placement.pageWidth,
      xDoc: placement.left,
      ydoc: placement.top,
      position,
    })),
  );
