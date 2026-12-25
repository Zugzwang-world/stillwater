// Keeps a tab's practice chain over a reload, in the browser's own database. If the browser does not
// allow that, a reload starts a fresh chain, and nothing else changes.
const DAYS = 2

let opened: Promise<IDBDatabase | null> | undefined
const database = () => (opened ??= new Promise<IDBDatabase | null>((done) => {
  try {
    const request = indexedDB.open('stillwater-practice', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('chains')
    request.onsuccess = () => { forgetOld(request.result); done(request.result) }
    request.onerror = () => done(null)
  } catch { done(null) }
}))
const chains = (db: IDBDatabase, mode: IDBTransactionMode) => db.transaction('chains', mode).objectStore('chains')
const answer = <T>(request: IDBRequest<T>) => new Promise<T | undefined>((done) => { request.onsuccess = () => done(request.result); request.onerror = () => done(undefined) })

/** A tab's name starts with the time it was opened. */
export const tabName = () => `${Date.now()}-${crypto.getRandomValues(new Uint32Array(1))[0]}`
const forgetOld = (db: IDBDatabase) => { chains(db, 'readwrite').delete(IDBKeyRange.upperBound(String(Date.now() - DAYS * 86_400_000))) }

export async function kept(name: string): Promise<any> {
  const db = await database()
  return db ? answer(chains(db, 'readonly').get(name)) : undefined
}
export async function keep(name: string, what: unknown) {
  const db = await database()
  if (db) await answer(chains(db, 'readwrite').put(what, name))
}
