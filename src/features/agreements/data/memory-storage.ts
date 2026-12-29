/** A stand-in for local storage in tests. */
export function memoryStorage(): Pick<Storage, 'getItem' | 'setItem' | 'key' | 'length'> {
  const values = new Map<string, string>();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => void values.set(key, value),
    key: (index) => [...values.keys()][index] ?? null,
    get length() {
      return values.size;
    },
  };
}
