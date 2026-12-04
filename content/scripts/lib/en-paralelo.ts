/** Aplica `f` a cada elemento con a lo más `n` tareas a la vez y conserva el orden del resultado. */
export async function enParalelo<T, R>(items: readonly T[], n: number, f: (item: T) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length);
  let siguiente = 0;
  await Promise.all(
    Array.from({ length: n }, async () => {
      while (siguiente < items.length) {
        const i = siguiente++;
        out[i] = await f(items[i] as T);
      }
    }),
  );
  return out;
}
