/**
 * Almacén temporal en memoria de ArrayBuffers de PDFs cargados durante la sesión.
 * Permite al EvidenceDrawer renderizar la página exacta del PDF original con PDF.js
 * sin subir archivos privados a servidores externos ni a Firestore.
 */
const pdfBufferCache = new Map<string, ArrayBuffer>();

const KNOWN_SAMPLE_URLS: Record<string, string> = {
  'especificacion_tecnica_vivienda_A01.pdf': '/samples/especificacion_tecnica_vivienda_A01.pdf',
  'presupuesto_obra_vivienda_A01.pdf': '/samples/presupuesto_obra_vivienda_A01.pdf',
  'Especificaciones_Metrados_Vivienda_Ate_Vitarte.pdf':
    '/samples/Especificaciones_Metrados_Vivienda_Ate_Vitarte.pdf',
  'Presupuesto_Estructuras_Vivienda_Ate_Vitarte.pdf':
    '/samples/Presupuesto_Estructuras_Vivienda_Ate_Vitarte.pdf',
};

export function registerPdfBuffer(fileName: string, buffer: ArrayBuffer): void {
  // Store a clean copy so detached ArrayBuffers from PDF.js workers never break later renders
  pdfBufferCache.set(fileName, buffer.slice(0));
}

export async function resolvePdfBuffer(fileName: string): Promise<ArrayBuffer | null> {
  const cached = pdfBufferCache.get(fileName);
  if (cached) {
    return cached.slice(0);
  }

  const sampleUrl = KNOWN_SAMPLE_URLS[fileName];
  if (sampleUrl) {
    try {
      const res = await fetch(sampleUrl);
      if (!res.ok) return null;
      const buf = await res.arrayBuffer();
      pdfBufferCache.set(fileName, buf.slice(0));
      return buf;
    } catch {
      return null;
    }
  }

  return null;
}

export function isPdfPreviewAvailable(fileName: string): boolean {
  return pdfBufferCache.has(fileName) || Boolean(KNOWN_SAMPLE_URLS[fileName]);
}
