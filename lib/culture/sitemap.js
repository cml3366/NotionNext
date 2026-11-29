import { books } from './books'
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
    ...topics.map(t => 'topics/' + t.slug),
    ...books.flatMap(book => [
      'books/' + book.slug,
      ...book.chapters.map(c => 'books/' + book.slug + '/' + c.id)
    ])
  ]
}
