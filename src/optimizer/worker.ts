// Runs the disc search off the main thread so the page stays responsive.
import { search, type SearchInput } from './search.ts'

self.onmessage = (e: MessageEvent<SearchInput>) => {
  try {
    const results = search(e.data, (done, total) => self.postMessage({ type: 'progress', done, total }))
    self.postMessage({ type: 'done', results })
  } catch (err) {
    self.postMessage({ type: 'error', message: err instanceof Error ? err.message : String(err) })
  }
}
