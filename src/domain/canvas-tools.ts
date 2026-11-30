import type { HelpStage } from './help-stage';

export type CanvasTool = { readonly tool: 'verTrazos' } | { readonly tool: 'pista' } | { readonly tool: 'diccionario'; readonly confirm: boolean };

export function canvasTools(_stage: HelpStage, _context: { readonly practice: boolean }): CanvasTool[] {
  return [];
}
