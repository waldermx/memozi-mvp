/**
 * Todos los textos de la interfaz (RNF-10). Los valores variables van entre llaves:
 * «{n}» se sustituye con format(). Ningún texto en español vive fuera de este archivo.
 */
export const es = {
  app: {
    nombre: 'MemoZi',
    descripcion: 'Escritura de caracteres chinos HSK 1 con repetición espaciada. Funciona sin conexión.',
    cargando: 'Cargando…',
    errorCarga: 'No se pudo cargar el contenido. Revisa tu conexión la primera vez y recarga la página.',
  },
  inicio: {
    titulo: 'Hoy',
    pendientes: 'Repasos pendientes: {n}',
    nuevas: 'Palabras nuevas disponibles: {n}',
    empezar: 'Empezar sesión',
    sinPendientes: 'No hay nada pendiente.',
    proximoRepaso: 'Próximo repaso: {fecha}',
    lecciones: 'Lecciones',
  },
  sesion: {
    progreso: '{actual} de {total}',
    palabraNueva: 'Palabra nueva',
    repaso: 'Repaso',
    etapaGuia: 'Etapa 1: trazos de guía',
    etapaContorno: 'Etapa 2: solo contorno',
    etapaLienzo: 'Etapa 3: lienzo en blanco',
    pinyin: 'Pinyin',
    significado: 'Significado',
    caracter: 'Carácter {n} de {total}',
    trazoEquivocado: 'Trazo equivocado. Inténtalo de nuevo.',
    pistaActiva: 'Pista: el trazo correcto está marcado.',
    verOrden: 'Ver orden de los trazos',
    salir: 'Salir',
    cargandoCaracter: 'Cargando el carácter…',
    sinDatos: 'Falta el trazo de este carácter en el paquete.',
  },
  resumen: {
    titulo: 'Sesión terminada',
    repasadas: 'Palabras repasadas: {n}',
    nuevas: 'Palabras nuevas: {n}',
    aciertos: 'Aciertos a la primera: {n}',
    proximo: 'Próximo repaso: {fecha}',
    sinProximo: 'No hay repasos programados todavía.',
    volver: 'Volver al inicio',
  },
  lecciones: {
    titulo: 'Lecciones',
    leccion: 'Lección {n}',
    volver: 'Volver al inicio',
  },
  errores: {
    palabraInexistente: 'Palabra inexistente en el catálogo: {id}',
    sinTrazos: 'Sin datos de trazo para {caracter}',
  },
  comun: {
    volver: 'Volver al inicio',
    bien: 'bien',
    otraVez: 'otra vez',
  },
} as const;

export type Strings = typeof es;
