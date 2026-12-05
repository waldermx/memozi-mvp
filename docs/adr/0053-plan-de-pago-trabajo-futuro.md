# ADR-0053. Plan de pago: trabajo futuro condicionado a la adopción

- **Estado:** Aceptada
- **Fecha:** 2026-12-05
- **Precisa:** ADR-0008 (Netlify primero y VPS con la suscripción), ADR-0001 y ADR-0007 (la «fase de suscripción»)

## Contexto
Desde el sprint 5, la pantalla Cuenta mostraba una tarjeta «Plan» con «Gratis» y «Pro · próximamente», copiada del diseño de Penpot (`docs/sprints/sprint-5.md`, desviación 3). No existe ningún plan de pago: no hay servidor de sincronización (RF-19 es Won't), ni cobro, ni fecha. Anunciar algo «próximamente» en una versión alpha promete lo que el proyecto no puede sostener y no lo pide ningún requisito de la especificación.

## Decisión
Decisión del autor (2026-12-05): «Plan Pro queda para trabajo futuro cuando la adopción sea suficiente para costear desarrollo y alojamiento».
1. La Cuenta deja de anunciar un plan. Quedan el perfil, el respaldo, los ajustes y «Acerca de»; se quitan los textos `cuenta.plan`, `cuenta.gratis` y `cuenta.pro` de `src/i18n/es.ts` y los estilos `.mz-plan`.
2. La suscripción del ADR-0008 (VPS con Docker) y la sincronización del ADR-0007 siguen siendo el diseño previsto, pero sin fecha: solo se retoman si la adopción alcanza para costear el desarrollo y el alojamiento.
3. La app completa sigue siendo gratuita y libre (AGPL-3.0-only).

## Consecuencias
- La pantalla Cuenta ya no promete nada que no exista. La prueba `tests/unit/ui/cuenta.test.ts` lo vigila.
- La tesis lo cita como trabajo futuro: el modelo de suscripción y la sincronización quedan fuera del alcance del prototipo.
- La Cuenta se aparta del diseño de Penpot en esa tarjeta; el diseño se puede actualizar o dejar como está.
- Si el plan de pago se retoma, hará falta un ADR nuevo que decida precio, servidor y cómo se cumple la política de privacidad (`docs/privacidad.md`, ADR-0009) con datos en un servidor.
