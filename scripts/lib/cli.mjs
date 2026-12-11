/** Valor que sigue a `flag` en los argumentos, o `fallback`. */
export const opt = (args, flag, fallback) => { const i = args.indexOf(flag); return i >= 0 ? args[i + 1] : fallback; };
