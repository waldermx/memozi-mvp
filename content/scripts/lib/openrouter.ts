/**
 * Acceso a OpenRouter para los borradores escritos con IA (ADR-0037 y ADR-0039). La llave se lee de
 * OPENROUTER_API_KEY o de ~/.config/claude-openrouter/key y nunca se imprime.
 */
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

export const MODELO_POR_OMISION = 'anthropic/claude-sonnet-5.5';

export function leerLlave(): string {
  const env = process.env.OPENROUTER_API_KEY;
  if (env !== undefined && env.trim() !== '') {
    return env.trim();
  }
  const archivo = join(homedir(), '.config', 'claude-openrouter', 'key');
  if (existsSync(archivo)) {
    return readFileSync(archivo, 'utf8').trim();
  }
  throw new Error('Falta la llave de OpenRouter (OPENROUTER_API_KEY o ~/.config/claude-openrouter/key)');
}

export async function pedir(llave: string, modelo: string, sistema: string, contenido: string): Promise<{ texto: string; costo: number }> {
  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${llave}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: modelo,
      temperature: 0.2,
      usage: { include: true },
      messages: [
        { role: 'system', content: sistema },
        { role: 'user', content: contenido },
      ],
    }),
  });
  if (!response.ok) {
    throw new Error(`OpenRouter respondió HTTP ${String(response.status)}: ${(await response.text()).slice(0, 300)}`);
  }
  const body = (await response.json()) as { choices?: { message?: { content?: string } }[]; usage?: { cost?: number } };
  return { texto: body.choices?.[0]?.message?.content ?? '', costo: body.usage?.cost ?? 0 };
}
