# Sprint 3: estado al pausar (2026-11-30)

Rama `sprint-3-escritura`. Este archivo se borra cuando se escriba `sprint-3.md` y se fusione.

## Hecho y verificado
- Tokens de los 4 temas generados desde Penpot, fuentes propias, 25 íconos y componentes DOM (ADR-0020).
- Dominio `character-attempt` (pista al 3.er error, deshacer, «Ver trazos» como pista; ADR-0021) y `word-status`.
- Interfaz nueva: presentación, lienzo con pasos/aviso/herramientas, diccionario con filtros y lecciones, ficha.
- Unitarias: 242 en verde. E2E: verde en la PC de casa, salvo «ver trazos cuenta como pista», que ya
  pasa en local (chromium) y falta confirmar en los 3 proyectos.
- Corregido: contraste del acento en Té (texto `--mz-on-accent`), `data-theme` en la prueba de navegación,
  señal `data-listo` del lienzo para que las pruebas no tracen antes de que arranque Hanzi Writer.

## Pendiente del sprint 3 (en orden)
1. Correr las E2E completas en casa: `scratchpad/tools/casa.sh 'CI=1 npx playwright test --reporter=line'`.
2. **Pedido nuevo del usuario:** mensajes como *toast* abajo al centro, opacos, sin mover el diseño:
   una sola región fija `role=status` creada una vez y a la que solo se le cambia el texto. Aplica a «Ese trazo
   no coincide», «Cambio guardado» y mensajes de respaldo. Se aparta de Penpot («Aviso y banner» en línea):
   registrarlo en un ADR-0022. Actualizar la prueba E2E del aviso.
3. Defecto visto: en el repaso, la etapa «contorno» (reaprendizaje, ADR-0018) se rotula «De memoria».
   Debe rotularse «Contorno».
4. Añadir la propuesta n.º 10 (qué cuenta como pista y qué hace Deshacer) a `docs/proceso-spec-driven.md` §6,
   y la fila del sprint 3 en §5.
5. Actualizar `docs/trazabilidad.md` (HU-01, HU-02, HU-10 y RF-17 parcial), escribir `docs/sprints/sprint-3.md`
   (desviaciones: par de contraste corregido, radical y origen no disponibles, audio diferido a HU-18), CHANGELOG,
   `npm run ci`, fusionar con `--no-ff` y etiquetar `sprint-3`.

Reglas que se mantienen: sin Co-Authored-By ni mención de IA en los commits; sin push; las E2E nunca en paralelo.
