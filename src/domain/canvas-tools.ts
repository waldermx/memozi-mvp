import type { HelpStage } from './help-stage';

/**
 * Herramientas bajo el lienzo según la etapa (ADR-0025, que sustituye las reglas 3 a 5 del ADR-0021;
 * pedidos n.º 4 a 8 del autor). Audio solo aparece con grabación o voz (HU-18, ADR-0029, ADR-0036).
 */
export type CanvasTool = { readonly tool: 'verTrazos'; readonly confirm: boolean } | { readonly tool: 'pista' } | { readonly tool: 'diccionario'; readonly confirm: boolean } | { readonly tool: 'audio' } | { readonly tool: 'noLaSe' };

export function canvasTools(stage: HelpStage, context: { readonly practice: boolean; readonly audio?: boolean; /** ADR-0044: palabra ya estudiada. */ readonly review?: boolean }): CanvasTool[] {
  const tools: CanvasTool[] = [];
  // Pedido n.º 5: ver la animación solo mientras el carácter está dibujado (guía y contorno).
  // ADR-0025, regla 7: en el contorno avisa antes, porque la etapa no se pasa. Pedido n.º 28: en la
  // guía, la primera vez que se escribe la palabra, la animación no tiene costo.
  if (stage !== 'lienzo') {
    tools.push({ tool: 'verTrazos', confirm: stage === 'contorno' && !context.practice });
  }
  // ADR-0025: en la guía el siguiente trazo ya está marcado; la pista no añade nada.
  if (stage !== 'guia') {
    tools.push({ tool: 'pista' });
  }
  // ADR-0015: practicar desde la ficha no necesita volver al diccionario.
  if (!context.practice) {
    // ADR-0023, regla 4: solo la etapa evaluada se califica, así que solo ahí se pide confirmar.
    tools.push({ tool: 'diccionario', confirm: stage === 'lienzo' });
  }
  // HU-18, ADR-0029 y ADR-0036: con grabación o voz local en chino, y el ajuste Audio activado.
  if (context.audio === true) {
    tools.push({ tool: 'audio' });
  }
  // ADR-0044: en el repaso, decir que no se sabe sin escribirla. Al final, lejos de la Pista.
  if (stage === 'lienzo' && context.review === true && !context.practice) {
    tools.push({ tool: 'noLaSe' });
  }
  return tools;
}
