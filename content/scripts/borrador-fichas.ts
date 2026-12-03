/**
 * Redacta el borrador de las tablas de la ficha (ADR-0039 y ADR-0048):
 * - content/data/radicales.psv: el significado en español de cada radical que usan los caracteres
 *   de HSK 1 a 6, a partir de CC-CEDICT (CC BY-SA 4.0). Las formas variantes sin entrada propia se
 *   explican con la entrada de su forma plena (礻 → 示).
 * - content/data/origen.psv: la pista de etimología de Make Me a Hanzi (LGPL-3.0) traducida.
 * - content/data/significados.psv: el significado del carácter solo, a partir de CC-CEDICT.
 *
 *   npx tsx content/scripts/borrador-fichas.ts [--modelo anthropic/claude-sonnet-5.5]
 *
 * No es parte de `content:build`. Las respuestas se guardan en content/sources/fichas-borrador/
 * (sin versionar), así que volver a correrlo solo pide los lotes que falten.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MODELO_POR_OMISION, leerLlave, pedir } from './lib/openrouter';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const CONTENT_DIR = join(ROOT, 'content');
const CONCURRENCIA = 4;
const LARGO_RADICAL = 40;
const LARGO_ORIGEN = 220;
/** ADR-0048: una glosa corta, como la del radical; tres acepciones caben en este largo. */
const LARGO_SIGNIFICADO = 60;
const HAN = /\p{Script=Han}/u;

/** Formas variantes que CC-CEDICT no registra solas, con la forma plena que sí registra. */
export const FORMA_PLENA: Readonly<Record<string, string>> = {
  礻: '示',
  钅: '金',
  阝: '阜 邑',
  乚: '乙',
  '⺼': '肉',
  '⺊': '卜',
  '⺌': '小',
  耂: '老',
  肀: '聿',
  '⺀': '冫',
  覀: '西',
  '⺗': '心',
  '⺳': '网',
};

const ESTILO_RADICALES = `Eres lexicógrafo de chino y español. Para una app que enseña a escribir caracteres chinos, das el significado en español de México de cada radical, tal como se entiende cuando forma parte de un carácter (氵 es «agua», 扌 es «mano», 亻 es «persona»).

Reglas:
- Parte de las definiciones en inglés de CC-CEDICT que se dan; no inventes.
- De una a tres palabras, en minúsculas, sin artículo, sin punto final, sin comillas.
- Sin caracteres chinos ni pinyin. Nunca uses el carácter «|».
- Si son dos ideas, sepáralas con «, » (por ejemplo «palabra, habla»).

Responde solo con una línea por radical, en el mismo orden, con este formato exacto:
radical|significado`;

const ESTILO_ORIGEN = `Eres traductor de inglés a español de México. Traduces pistas breves sobre el origen de caracteres chinos (de Make Me a Hanzi) para una app que enseña a escribirlos.

Reglas:
- Traduce fielmente; no agregues datos que no estén en la pista.
- Conserva tal cual los caracteres chinos que aparezcan, con un espacio antes y después cuando estén en medio de la frase.
- Empieza con mayúscula y no pongas punto final. Sin comillas tipográficas extra; si el inglés cita un significado entre comillas, usa «».
- Nunca uses el carácter «|». Como máximo ${String(LARGO_ORIGEN)} caracteres.
- Una pista de una sola palabra (por ejemplo «mouth») se traduce con una sola palabra («boca»).

Responde solo con una línea por carácter, en el mismo orden, con este formato exacto:
carácter|pista en español`;

const ESTILO_SIGNIFICADOS = `Eres lexicógrafo de chino y español. Para una app que enseña a escribir caracteres chinos, das el significado en español de México de cada carácter por separado, tal como se entiende al verlo solo (好 es «bueno», 子 es «hijo», 学 es «estudiar»).

Reglas:
- Parte de las definiciones en inglés de CC-CEDICT que se dan; no inventes.
- Hasta tres acepciones, de la más común a la menos común, separadas con «; ».
- En minúsculas, sin artículo, sin punto final, sin comillas. Si la entrada es un apellido, empieza por «apellido».
- Sin caracteres chinos, sin pinyin y sin notas gramaticales como «(before a verb)». Nunca uses el carácter «|».
- Como máximo ${String(LARGO_SIGNIFICADO)} caracteres.

Responde solo con una línea por carácter, en el mismo orden, con este formato exacto:
carácter|significado`;

interface Elemento {
  readonly clave: string;
  readonly descripcion: string;
}

export function parsearPares(texto: string, claves: readonly string[], largo: number, sinChino: boolean, sinPinyin = false): { pares: Map<string, string>; errores: string[] } {
  const esperadas = new Set(claves);
  const pares = new Map<string, string>();
  const errores: string[] = [];
  for (const linea of texto.split('\n')) {
    const limpia = linea.trim();
    if (limpia === '') {
      continue;
    }
    const partes = limpia.split('|');
    const clave = partes[0]?.trim() ?? '';
    const valor = (partes[1] ?? '').trim().replace(/\.$/, '');
    if (partes.length !== 2 || valor === '') {
      errores.push(`línea mal formada: «${limpia}»`);
    } else if (!esperadas.has(clave)) {
      errores.push(`clave inesperada: ${clave}`);
    } else if (pares.has(clave)) {
      errores.push(`${clave}: repetido`);
    } else if (valor.length > largo) {
      errores.push(`${clave}: más de ${String(largo)} caracteres`);
    } else if (sinChino && HAN.test(valor)) {
      errores.push(`${clave}: tiene chino`);
    } else if (sinPinyin && /[āǎēěīǐōǒūǔǖǘǚǜ]|[a-zü]+[1-5]/i.test(valor)) {
      errores.push(`${clave}: tiene pinyin`);
    } else {
      pares.set(clave, valor);
    }
  }
  for (const clave of claves) {
    if (!pares.has(clave) && !errores.some((e) => e.startsWith(`${clave}:`))) {
      errores.push(`${clave}: falta en la respuesta`);
    }
  }
  return { pares, errores };
}

async function porLotes(
  nombre: string,
  elementos: readonly Elemento[],
  tamano: number,
  estilo: string,
  largo: number,
  sinChino: boolean,
  sinPinyin: boolean,
  modelo: string,
): Promise<{ pares: Map<string, string>; costo: number }> {
  const llave = leerLlave();
  const cache = join(CONTENT_DIR, 'sources', 'fichas-borrador', nombre);
  mkdirSync(cache, { recursive: true });
  const lotes: { indice: number; elementos: Elemento[] }[] = [];
  for (let start = 0; start < elementos.length; start += tamano) {
    lotes.push({ indice: lotes.length, elementos: elementos.slice(start, start + tamano) });
  }
  const pares = new Map<string, string>();
  let costo = 0;
  const pendientes = [...lotes];
  const trabajar = async (): Promise<void> => {
    for (let lote = pendientes.shift(); lote !== undefined; lote = pendientes.shift()) {
      const archivo = join(cache, `lote-${String(lote.indice).padStart(3, '0')}.txt`);
      const claves = lote.elementos.map((e) => e.clave);
      let resultado = parsearPares(existsSync(archivo) ? readFileSync(archivo, 'utf8') : '', claves, largo, sinChino, sinPinyin);
      for (let intento = 0; resultado.errores.length > 0 && intento < 3; intento += 1) {
        let respuesta: { texto: string; costo: number };
        try {
          respuesta = await pedir(llave, modelo, estilo, lote.elementos.map((e) => e.descripcion).join('\n'));
        } catch (error: unknown) {
          console.error(`${nombre}, lote ${String(lote.indice)}, intento ${String(intento + 1)}: ${error instanceof Error ? error.message : String(error)}`);
          continue;
        }
        costo += respuesta.costo;
        resultado = parsearPares(respuesta.texto, claves, largo, sinChino, sinPinyin);
        if (resultado.errores.length === 0) {
          writeFileSync(archivo, respuesta.texto);
        } else {
          console.error(`${nombre}, lote ${String(lote.indice)}, intento ${String(intento + 1)}: ${resultado.errores.slice(0, 3).join('; ')}`);
        }
      }
      if (resultado.errores.length > 0) {
        throw new Error(`${nombre}: lote ${String(lote.indice)} sin respuesta válida tras 3 intentos`);
      }
      for (const [k, v] of resultado.pares) {
        pares.set(k, v);
      }
      console.log(`${nombre}: lote ${String(lote.indice + 1)} de ${String(lotes.length)} listo`);
    }
  };
  await Promise.all(Array.from({ length: CONCURRENCIA }, trabajar));
  return { pares, costo };
}

function caracteresHsk(): string[] {
  const vistos = new Set<string>();
  for (const n of [1, 2, 3, 4, 5, 6]) {
    for (const linea of readFileSync(join(CONTENT_DIR, 'data', `hsk${String(n)}.psv`), 'utf8').split('\n')) {
      if (linea.trim() === '' || linea.startsWith('#')) {
        continue;
      }
      for (const ch of Array.from(linea.split('|')[1] ?? '')) {
        vistos.add(ch);
      }
    }
  }
  return [...vistos];
}

function definicionesCedict(): Map<string, string[]> {
  const texto = execFileSync('unzip', ['-p', join(CONTENT_DIR, 'sources', 'cedict.zip'), 'cedict_ts.u8'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const mapa = new Map<string, string[]>();
  for (const linea of texto.split('\n')) {
    const m = /^\S+ (\S+) \[([^\]]+)\] \/(.*)\/\s*$/.exec(linea);
    if (m?.[1] === undefined || m[2] === undefined || m[3] === undefined) {
      continue;
    }
    const lista = mapa.get(m[1]) ?? [];
    lista.push(`[${m[2]}] ${m[3].split('/').join('; ')}`);
    mapa.set(m[1], lista);
  }
  return mapa;
}

const limpiar = (s: string): string => s.replace(/\s+/g, ' ').trim();

async function main(): Promise<void> {
  const i = process.argv.indexOf('--modelo');
  const modelo = i > 0 ? (process.argv[i + 1] ?? MODELO_POR_OMISION) : MODELO_POR_OMISION;
  type Entrada = { character: string; radical?: string; etymology?: { type?: string; hint?: string; semantic?: string; phonetic?: string } };
  const dictionary = new Map<string, Entrada>();
  for (const linea of readFileSync(join(CONTENT_DIR, 'sources', 'dictionary.txt'), 'utf8').split('\n')) {
    if (linea.trim() !== '') {
      const e = JSON.parse(linea) as Entrada;
      dictionary.set(e.character, e);
    }
  }
  const caracteres = caracteresHsk();
  const cedict = definicionesCedict();

  const radicales = [...new Set(caracteres.map((c) => dictionary.get(c)?.radical).filter((r): r is string => r !== undefined))].sort();
  const elementosRadical = radicales.map((r) => {
    const formas = (FORMA_PLENA[r] ?? r).split(' ');
    const defs = formas.flatMap((f) => (cedict.get(f) ?? []).map((d) => (f === r ? d : `(forma plena ${f}) ${d}`)));
    if (defs.length === 0) {
      throw new Error(`${r}: sin entrada en CC-CEDICT ni forma plena conocida`);
    }
    return { clave: r, descripcion: `${r}: ${defs.slice(0, 4).join(' || ')}` };
  });

  const TIPOS = ['pictographic', 'ideographic', 'pictophonetic'];
  const elementosOrigen = caracteres.flatMap((c) => {
    const ety = dictionary.get(c)?.etymology;
    if (ety?.hint === undefined || limpiar(ety.hint) === '' || ety.type === undefined || !TIPOS.includes(ety.type)) {
      return [];
    }
    const partes = ety.type === 'pictophonetic' ? ` [significado: ${ety.semantic ?? '?'}, sonido: ${ety.phonetic ?? '?'}]` : '';
    return [{ clave: c, descripcion: `${c}|${ety.type}${partes}|${limpiar(ety.hint)}` }];
  });

  const r = await porLotes('radicales', elementosRadical, 60, ESTILO_RADICALES, LARGO_RADICAL, true, false, modelo);
  const o = await porLotes('origen', elementosOrigen, 80, ESTILO_ORIGEN, LARGO_ORIGEN, false, false, modelo);
  // ADR-0048: la glosa del carácter solo. Todos los caracteres de HSK 1 a 6 tienen entrada propia
  // en CC-CEDICT (medido el 2026-12-02), así que la tabla cubre los 2 632.
  const elementosSignificado = caracteres.map((c) => {
    const defs = cedict.get(c);
    if (defs === undefined) {
      throw new Error(`${c}: sin entrada en CC-CEDICT`);
    }
    return { clave: c, descripcion: `${c}|${defs.slice(0, 4).join(' || ')}` };
  });
  const s = await porLotes('significados', elementosSignificado, 60, ESTILO_SIGNIFICADOS, LARGO_SIGNIFICADO, true, true, modelo);
  const fecha = new Date().toISOString().slice(0, 10);
  writeFileSync(
    join(CONTENT_DIR, 'data', 'radicales.psv'),
    [
      `# Significado en español de los ${String(radicales.length)} radicales que usan los caracteres de HSK 1 a 6 (ADR-0039). Columnas: radical|significado`,
      `# Borrador escrito con IA (${modelo}, por OpenRouter, ${fecha}) a partir de CC-CEDICT, con content/scripts/borrador-fichas.ts.`,
      '# Las formas variantes sin entrada propia usan la de su forma plena (礻 → 示). Licencia CC BY-SA 4.0. Pendiente de revisión.',
      ...radicales.map((rad) => `${rad}|${r.pares.get(rad) ?? ''}`),
      '',
    ].join('\n'),
  );
  writeFileSync(
    join(CONTENT_DIR, 'data', 'origen.psv'),
    [
      `# Origen de ${String(elementosOrigen.length)} caracteres de HSK 1 a 6 (ADR-0039). Columnas: caracter|pista`,
      `# Pistas de etimología de Make Me a Hanzi (dictionary.txt), traducidas con IA (${modelo}, por OpenRouter, ${fecha}) con`,
      '# content/scripts/borrador-fichas.ts. Licencia LGPL-3.0 o posterior, la de su fuente. Pendiente de revisión.',
      ...elementosOrigen.map((e) => `${e.clave}|${o.pares.get(e.clave) ?? ''}`),
      '',
    ].join('\n'),
  );
  writeFileSync(
    join(CONTENT_DIR, 'data', 'significados.psv'),
    [
      `# Significado de ${String(elementosSignificado.length)} caracteres de HSK 1 a 6 por separado (ADR-0048). Columnas: caracter|significado`,
      `# Borrador escrito con IA (${modelo}, por OpenRouter, ${fecha}) a partir de CC-CEDICT con`,
      '# content/scripts/borrador-fichas.ts. Licencia CC BY-SA 4.0. Pendiente de revisión.',
      ...elementosSignificado.map((e) => `${e.clave}|${s.pares.get(e.clave) ?? ''}`),
      '',
    ].join('\n'),
  );
  console.log(`${String(radicales.length)} radicales, ${String(elementosOrigen.length)} orígenes y ${String(elementosSignificado.length)} significados escritos. Costo: ${(r.costo + o.costo + s.costo).toFixed(4)} USD.`);
}

if (process.argv[1] !== undefined && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
