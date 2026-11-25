const pendingImportKey = (steamId: string) => `initialImport:${steamId}`;

export function markInitialImportPending(steamId: string) {
  localStorage.setItem(pendingImportKey(steamId), 'true');
}

export function hasPendingInitialImport(steamId: string) {
  return localStorage.getItem(pendingImportKey(steamId)) === 'true';
}

export function clearPendingInitialImport(steamId: string) {
  localStorage.removeItem(pendingImportKey(steamId));
}
