import fs from 'node:fs'
import path from 'node:path'
import manifest from '@/content/books/yingxu/manifest.json'
export { manifest }
export function readChapter(id) {
  if (!manifest.chapters.some(c => c.id === id)) return null
  return JSON.parse(
    fs.readFileSync(
      path.join(process.cwd(), 'content/books/yingxu', id + '.json'),
      'utf8'
    )
  )
}
