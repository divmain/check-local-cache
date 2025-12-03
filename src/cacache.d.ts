declare module 'cacache' {
  export function ls(cachePath: string): Promise<Record<string, unknown>>;
}
