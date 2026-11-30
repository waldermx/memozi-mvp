// Exportación de los tokens y las tipografías de Penpot a design/penpot/tokens.json (ADR-0020).
// Se ejecuta en el contexto de plugins de Penpot (herramienta execute_code del servidor MCP de Penpot).
// El resultado se guarda con «origen» al principio, sangría de dos espacios y un salto de línea final;
// después, `npm run design:tokens` regenera src/ui/tema/tokens.css.
const lib = penpot.library.local;
const t = lib.tokens;
return {
  temas: t.themes.map((th) => ({ name: th.name, group: th.group, sets: th.activeSets.map((s) => s.name) })),
  conjuntos: t.sets.map((s) => ({ name: s.name, tokens: s.tokens.map((k) => ({ name: k.name, type: k.type, value: k.value, description: k.description ?? '' })) })),
  tipografias: lib.typographies.map((y) => ({ name: y.name, path: y.path, fontFamily: y.fontFamily, fontWeight: y.fontWeight, fontStyle: y.fontStyle, fontSize: y.fontSize, lineHeight: y.lineHeight, letterSpacing: y.letterSpacing, textTransform: y.textTransform })),
};
