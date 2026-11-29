/**
 * PDFs of the language workshop live in IndexedDB (localStorage caps at ~5 MB).
 * Only metadata goes to the dataset; the JSON backup embeds the files as base64.
 */
const DB = 'personal-hub-files'
const STORE = 'pdfs'

export interface StoredFile {
  id: string
  name: string
  type: string
  blob: Blob
  saved_at: string
}

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('Este navegador no permite guardar archivos (IndexedDB no disponible).'))
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' })
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error ?? new Error('No se ha podido abrir el almacén de archivos.'))
  })
}

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open()
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE, mode)
    const req = fn(tx.objectStore(STORE))
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error ?? new Error('Error del almacén de archivos.'))
    tx.oncomplete = () => db.close()
  })
}

export const putFile = (f: StoredFile) => run('readwrite', (s) => s.put(f)).then(() => undefined)
export const getFile = (id: string) => run<StoredFile | undefined>('readonly', (s) => s.get(id) as IDBRequest<StoredFile | undefined>)
export const deleteFile = (id: string) => run('readwrite', (s) => s.delete(id)).then(() => undefined)
export const allFiles = () => run<StoredFile[]>('readonly', (s) => s.getAll() as IDBRequest<StoredFile[]>)

export async function blobToBase64(b: Blob): Promise<string> {
  const buf = new Uint8Array(await b.arrayBuffer())
  let bin = ''
  for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000))
  return btoa(bin)
}
export function base64ToBlob(data: string, type: string): Blob {
  const bin = atob(data)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return new Blob([out], { type })
}
