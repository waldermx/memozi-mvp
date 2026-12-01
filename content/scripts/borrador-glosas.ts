/**
 * Redacta el borrador de las glosas en español de un nivel HSK (ADR-0037).
 *
 *   npx tsx content/scripts/borrador-glosas.ts 4 [--modelo anthropic/claude-sonnet-5.5]
 *
 * No es parte de `content:build`: se corre una vez por nivel y su salida, content/data/hskN.psv,
 * se versiona y se revisa como cualquier tabla curada. Las glosas salen de los significados en
 * inglés de CC-CEDICT que trae la lista del nivel, así que conservan su licencia (CC BY-SA 4.0), y
 * el paquete declara en la fuente de cada definición que son un borrador escrito con IA (ADR-0019).
 *
 * La llave de OpenRouter se lee de OPENROUTER_API_KEY o de ~/.config/claude-openrouter/key y
 * nunca se imprime. Las respuestas se guardan en content/sources/glosas-borrador/ (sin versionar),
 * de modo que volver a correr el script solo pide los lotes que falten.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const CONTENT_DIR = join(ROOT, 'content');
const MODELO_POR_OMISION = 'anthropic/claude-sonnet-5.5';
const TAMANO_LOTE = 50;
const CONCURRENCIA = 4;
const LARGO_MAXIMO = 110;

interface ListWord {
  readonly simplified: string;
  readonly pos?: readonly string[];
  readonly forms: readonly {
    readonly transcriptions: { readonly pinyin: string };
    readonly meanings: readonly string[];
    readonly classifiers?: readonly string[];
  }[];
}

interface Glosa {
  readonly numero: number;
  readonly lectura: number;
  readonly texto: string;
}

const ESTILO = `Eres lexicógrafo de chino y español. Redactas glosas breves en español de México para una app que enseña a escribir las palabras del examen HSK (lista de 2010).

Reglas:
- Traduce a partir de los significados en inglés que se dan (vienen de CC-CEDICT); no inventes acepciones que no estén ahí.
- Si la palabra tiene varias lecturas, elige la que corresponde a la palabra en el vocabulario del HSK (la de uso más común) y da solo sus acepciones.
- Como máximo tres acepciones, de la más común a la menos común. Separa acepciones distintas con «; » y sinónimos de una misma acepción con «, ».
- Aclaraciones breves entre paréntesis, por ejemplo «(clasificador)», «(en exclamaciones)», «(punto cardinal)».
- Sin punto final, sin comillas, sin el pinyin y sin la palabra china. Nunca uses el carácter «|».
- Verbos en infinitivo; sustantivos sin artículo. Léxico de México (jugo, elevador, celular, carro).
- Como máximo ${String(LARGO_MAXIMO)} caracteres por glosa.

Ejemplos del estilo (de otras palabras):
电梯 → elevador
段 → tramo, fragmento (clasificador)
多么 → qué (en exclamaciones), cuán
分 → dividir; minuto; punto (calificación)
还是 → o (en preguntas); todavía; más vale
接 → recibir, recoger (a alguien); contestar

Responde solo con una línea por palabra, en el mismo orden, con este formato exacto:
número|lectura elegida (1, 2…)|glosa`;

function leerLlave(): string {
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

function leerLista(level: number): ListWord[] {
  const manifest = JSON.parse(readFileSync(join(CONTENT_DIR, 'sources.json'), 'utf8')) as { sources: { file: string; sha256: string }[] };
  const file = `hsk-${String(level)}.json`;
  const entry = manifest.sources.find((s) => s.file === file);
  const path = join(CONTENT_DIR, 'sources', file);
  if (entry === undefined || !existsSync(path)) {
    throw new Error(`Falta ${file}: corre antes npm run content:build o descárgalo a content/sources/`);
  }
  const data = readFileSync(path);
  if (createHash('sha256').update(data).digest('hex') !== entry.sha256) {
    throw new Error(`SHA-256 de ${file} no coincide con content/sources.json`);
  }
  return JSON.parse(data.toString('utf8')) as ListWord[];
}

function describir(numero: number, word: ListWord): string {
  const lecturas = word.forms.map((form, i) => {
    const cl = form.classifiers !== undefined && form.classifiers.length > 0 ? ` [clasificador: ${form.classifiers.join(', ')}]` : '';
    return `  ${String(i + 1)}) ${form.transcriptions.pinyin}: ${form.meanings.join(' / ')}${cl}`;
  });
  const pos = word.pos !== undefined && word.pos.length > 0 ? ` (${word.pos.join(', ')})` : '';
  return `${String(numero)}. ${word.simplified}${pos}\n${lecturas.join('\n')}`;
}

export function parsearRespuesta(texto: string, esperados: readonly { numero: number; lecturas: number }[]): { glosas: Glosa[]; errores: string[] } {
  const porNumero = new Map(esperados.map((e) => [e.numero, e.lecturas]));
  const glosas: Glosa[] = [];
  const errores: string[] = [];
  const vistos = new Set<number>();
  for (const linea of texto.split('\n')) {
    const limpia = linea.trim();
    if (limpia === '') {
      continue;
    }
    const partes = limpia.split('|');
    if (partes.length !== 3) {
      errores.push(`línea mal formada: «${limpia}»`);
      continue;
    }
    const numero = Number(partes[0]);
    const lectura = Number(partes[1]);
    const glosa = (partes[2] ?? '').trim().replace(/\.$/, '');
    const lecturas = porNumero.get(numero);
    if (lecturas === undefined) {
      errores.push(`número inesperado: ${String(numero)}`);
      continue;
    }
    if (vistos.has(numero)) {
      errores.push(`${String(numero)}: repetido`);
      continue;
    }
    if (!Number.isInteger(lectura) || lectura < 1 || lectura > lecturas) {
      errores.push(`${String(numero)}: lectura fuera de rango (${partes[1] ?? ''})`);
      continue;
    }
    if (glosa === '' || glosa.length > LARGO_MAXIMO) {
      errores.push(`${String(numero)}: glosa vacía o de más de ${String(LARGO_MAXIMO)} caracteres`);
      continue;
    }
    vistos.add(numero);
    glosas.push({ numero, lectura, texto: glosa });
  }
  for (const { numero } of esperados) {
    if (!vistos.has(numero)) {
      errores.push(`${String(numero)}: falta en la respuesta`);
    }
  }
  return { glosas, errores };
}

async function pedir(llave: string, modelo: string, contenido: string): Promise<{ texto: string; costo: number }> {
  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${llave}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: modelo,
      temperature: 0.2,
      usage: { include: true },
      messages: [
        { role: 'system', content: ESTILO },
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

async function main(): Promise<void> {
  const level = Number(process.argv[2]);
  if (![4, 5, 6].includes(level)) {
    throw new Error('Uso: borrador-glosas.ts <4|5|6> [--modelo id]');
  }
  const i = process.argv.indexOf('--modelo');
  const modelo = i > 0 ? (process.argv[i + 1] ?? MODELO_POR_OMISION) : MODELO_POR_OMISION;
  const lista = leerLista(level);
  const llave = leerLlave();
  const cache = join(CONTENT_DIR, 'sources', 'glosas-borrador', `hsk${String(level)}`);
  mkdirSync(cache, { recursive: true });

  const lotes: { indice: number; palabras: { numero: number; word: ListWord }[] }[] = [];
  for (let start = 0; start < lista.length; start += TAMANO_LOTE) {
    lotes.push({
      indice: lotes.length,
      palabras: lista.slice(start, start + TAMANO_LOTE).map((word, k) => ({ numero: start + k + 1, word })),
    });
  }

  const glosas = new Map<number, Glosa>();
  let costo = 0;
  const pendientes = [...lotes];
  const trabajar = async (): Promise<void> => {
    for (let lote = pendientes.shift(); lote !== undefined; lote = pendientes.shift()) {
      const archivo = join(cache, `lote-${String(lote.indice).padStart(3, '0')}.txt`);
      const esperados = lote.palabras.map((p) => ({ numero: p.numero, lecturas: p.word.forms.length }));
      let texto = existsSync(archivo) ? readFileSync(archivo, 'utf8') : '';
      let resultado = parsearRespuesta(texto, esperados);
      for (let intento = 0; resultado.errores.length > 0 && intento < 3; intento += 1) {
        let respuesta: { texto: string; costo: number };
        try {
          respuesta = await pedir(llave, modelo, lote.palabras.map((p) => describir(p.numero, p.word)).join('\n\n'));
        } catch (error: unknown) {
          // Un corte de red cuenta como un intento fallido, no detiene los demás lotes.
          console.error(`Lote ${String(lote.indice)}, intento ${String(intento + 1)}: ${error instanceof Error ? error.message : String(error)}`);
          continue;
        }
        costo += respuesta.costo;
        texto = respuesta.texto;
        resultado = parsearRespuesta(texto, esperados);
        if (resultado.errores.length === 0) {
          writeFileSync(archivo, texto);
        } else {
          console.error(`Lote ${String(lote.indice)}, intento ${String(intento + 1)}: ${resultado.errores.slice(0, 3).join('; ')}`);
        }
      }
      if (resultado.errores.length > 0) {
        throw new Error(`Lote ${String(lote.indice)} sin respuesta válida tras 3 intentos`);
      }
      for (const g of resultado.glosas) {
        glosas.set(g.numero, g);
      }
      console.log(`HSK ${String(level)}: lote ${String(lote.indice + 1)} de ${String(lotes.length)} listo`);
    }
  };
  await Promise.all(Array.from({ length: CONCURRENCIA }, trabajar));

  const fecha = new Date().toISOString().slice(0, 10);
  const filas = lista.map((word, k) => {
    const g = glosas.get(k + 1);
    const form = g === undefined ? undefined : word.forms[g.lectura - 1];
    if (g === undefined || form === undefined) {
      throw new Error(`${word.simplified}: sin glosa`);
    }
    return `${String(k + 1)}|${word.simplified}|${form.transcriptions.pinyin}|${g.texto}`;
  });
  const cabecera = [
    `# HSK ${String(level)} (lista de 2010; ${String(lista.length)} palabras que no están en un nivel inferior, según complete-hsk-vocabulary,`,
    '# commit 4ce901f). Columnas separadas por «|»:',
    '# número | forma simplificada | pinyin con tonos (sílabas separadas por espacio) | significado en español',
    `# Las glosas en español son un borrador escrito con IA (${modelo}, por OpenRouter, ${fecha}) a partir de los`,
    '# significados de CC-CEDICT, con content/scripts/borrador-glosas.ts; están pendientes de la revisión del autor (ADR-0037).',
  ];
  writeFileSync(join(CONTENT_DIR, 'data', `hsk${String(level)}.psv`), `${[...cabecera, ...filas].join('\n')}\n`);
  console.log(`HSK ${String(level)}: ${String(filas.length)} glosas escritas. Costo de esta corrida: ${costo.toFixed(4)} USD.`);
}

if (process.argv[1] !== undefined && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
