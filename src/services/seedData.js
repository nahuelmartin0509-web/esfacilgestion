/**
 * Definición de las 5 etapas rápidas del Pipeline por cliente.
 */

export const PIPELINE_STAGES = [
  { key: 'propuesta', label: 'Propuesta', placeholder: 'Ej: Propuesta enviada con 2 planes...' },
  { key: 'maqueta', label: 'Maqueta', placeholder: 'Ej: Boceto hero + catálogo en Figma...' },
  { key: 'segmento', label: 'Segmento', placeholder: 'Ej: Público GBA / Córdoba 25-50 años...' },
  { key: 'cierre', label: 'Cierre', placeholder: 'Ej: Reunión de cierre confirmada...' },
  { key: 'venta', label: 'Venta', placeholder: 'Ej: Seña 60% acreditada y contrato firmado...' },
];

export function createEmptyPipeline() {
  return {
    propuesta: { done: false, note: null },
    maqueta: { done: false, note: null },
    segmento: { done: false, note: null },
    cierre: { done: false, note: null },
    venta: { done: false, note: null },
  };
}
