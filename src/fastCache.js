export function loadFastCacheSync() {
  return null;
}

export async function loadFastCacheIDB() {
  return null;
}

export function saveFastCache() {}

export function stripHeavyLocations(items) {
  return Array.isArray(items) ? items : [];
}

export function stripHeavyUsers(items) {
  return Array.isArray(items) ? items : [];
}

export function stripHeavyChats(items) {
  return Array.isArray(items) ? items : [];
}
