const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

/** How the Ask Pip shortcut is written on this platform. */
export const PIP_SHORTCUT = isMac ? '⌘K' : 'Ctrl K';
