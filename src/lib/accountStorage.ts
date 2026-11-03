let activeUserId: string | null = null;

/** The signed-in account owning local saves in this browser tab. */
export function setActiveStorageUser(userId: string | null): void {
  activeUserId = userId;
}

export function accountStorageKey(baseKey: string): string {
  return `${baseKey}:user:${activeUserId ?? 'guest'}`;
}
