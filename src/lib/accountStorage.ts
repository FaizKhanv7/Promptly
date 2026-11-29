// Every save in this browser is scoped under one local learner. The suffix is
// kept so progress saved by earlier versions of the site still loads.
export function accountStorageKey(baseKey: string): string {
  return `${baseKey}:user:guest`;
}
