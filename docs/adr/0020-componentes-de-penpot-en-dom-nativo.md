# ADR-0020. Componentes de Penpot en DOM nativo con tokens generados

- **Estado:** Aceptada
- **Fecha:** 2026-11-30 (sprint 3)
- **Sustituye a:** ADR-0012

## Contexto
El ADR-0012 dejó la interfaz en DOM nativo «hasta conectar el diseño de Penpot», con estilos provisionales (azul, 8 px de radio, fuentes del sistema). El diseño de Penpot ya está disponible por su API. Tiene cuatro cosas:
- 77 tokens `mz.*` en cuatro conjuntos: Calma, que es el tema por defecto, Calma oscuro, Pop y Té.
- 12 tipografías.
- 17 componentes: Botón, Botón de ícono, Botón de herramienta, Barra superior, Barra de progreso, Indicador de pasos, Aviso y banner, Lienzo, Casilla del diccionario, Fila de palabra, Tarjeta, Tarjeta de opción, Grupo de opciones, Miniatura de orden, Navegación, Sello y Estampa.
- Las pantallas de teléfono, tableta y escritorio.

Los temas no solo cambian colores: Té cambia radios, familias y mayúsculas, y Pop agrega bordes gruesos y sombras duras.

## Decisión
1. **Los tokens salen de Penpot, no se escriben a mano.**
   - La exportación de la biblioteca de Penpot se versiona en `design/penpot/tokens.json`.
   - `npm run design:tokens` genera `src/ui/tema/tokens.css` con las variables `--mz-*` de los cuatro temas en `:root[data-theme='…']`, y una clase `.mz-t-*` por cada tipografía.
   - Una prueba (`tests/integration/design-tokens.test.ts`) exige que el CSS publicado sea idéntico al generado. También comprueba el contraste AA de cada tema: texto ≥ 4,5:1 y componentes ≥ 3:1.
2. **Cada componente de Penpot es una función en `src/ui/componentes/`.**
   - Cada función devuelve un elemento del DOM con el mismo nombre de clase (`mz-boton`, `mz-casilla`…).
   - Solo usa variables `--mz-*`: un tema nunca toca la maquetación.
   - Sigue sin framework y sin `innerHTML` con texto (RNF-11).
3. **Las fuentes se sirven desde la app**, recortadas a los glifos que usa MemoZi y con su licencia OFL al lado (RNF-05: ninguna petición a terceros).
4. **Lienzo y Hanzi Writer.** La librería necesita colores literales, así que el lienzo lee los valores calculados de las variables del tema al montarse, en lugar de usar los hexadecimales fijos del borrador.

## Alternativas descartadas
- **Ionic.** Se planteó al inicio (ADR-0002 lo dejaba opcional). Trae su propia biblioteca de componentes con aspecto móvil, que compite con la de Penpot: habría que rehacer o sobrescribir cada componente para que se pareciera al diseño, y la app cargaría código que no usa. Capacitor no depende de Ionic, así que el APK sigue saliendo del mismo código (decisión del autor, 2026-11-30).
- **Preact con JSX.** Agrega una dependencia pequeña (MIT, unos 4 KB) y una forma más cómoda de escribir vistas con estado. A cambio, obliga a reescribir las vistas que ya funcionan y agrega una librería de pruebas de componentes. Las pantallas del MVP se resuelven con funciones que devuelven nodos. Se reconsidera si la sincronización (Won't) trae pantallas con mucho estado compartido.
- **Web Components.** Encapsulan el estilo con Shadow DOM, pero ese encapsulamiento impide que las variables del tema y las clases de tipografía lleguen a los componentes sin repetirlas.
- **Copiar los valores de Penpot a mano.** Es lo que hacía la propuesta de `~/Desarrollo/memozi/design/temas/`. Los valores se desincronizan al primer ajuste en Penpot.

## Consecuencias
- Para cambiar un color, un radio o una tipografía, se cambia en Penpot, se vuelve a exportar y se corre `npm run design:tokens`. La prueba falla si alguien edita el CSS a mano.
- El selector de tema (RF-17, sprint 5) solo tiene que poner `data-theme` en `<html>`.
- La prueba de cadenas (RNF-10) recorre también las subcarpetas de `src/ui`.
