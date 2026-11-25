export function getSteamIdValidationErrorKey(value: string) {
  if (value === '') {
    return 'SteamIdRequired';
  }

  return /^\d+$/.test(value) ? null : 'SteamIdError';
}

export function isSteamIdLookupValue(value: string) {
  return value.length > 0 && /^\d+$/.test(value);
}

export function clearActiveSteamAccount(steamId: string) {
  if (localStorage.getItem('steamId') !== steamId) return false;
  localStorage.removeItem('steamId');
  sessionStorage.removeItem(`updated:${steamId}`);
  return true;
}
