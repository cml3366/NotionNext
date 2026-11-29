import manifest from '@/content/books/yingxu/manifest.json'
import { topics } from './catalog'
export function culturePaths() {
  return [
    'explore',
    'notes',
    'library',
    'shop',
    'community',
    'about',
    'policies',
    'books/yingxu',
    ...topics.map(t => 'topics/' + t.slug),
    ...manifest.chapters.map(c => 'books/yingxu/' + c.id)
  ]
}
