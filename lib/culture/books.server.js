import fs from 'node:fs'
import path from 'node:path'
import { getBook } from './books'
export function readChapter(slug, id) {
  if (!getBook(slug)?.chapters.some(c => c.id === id)) return null
  return JSON.parse(
    fs.readFileSync(
      path.join(process.cwd(), 'content/books', slug, id + '.json'),
      'utf8'
    )
  )
}
