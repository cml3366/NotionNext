import yingxu from '@/content/books/yingxu/manifest.json'
import yiliang from '@/content/books/yiliang/manifest.json'
export const books = [
  {
    ...yiliang,
    number: '02',
    en: 'YI LIANG TONG FU',
    category: '易学与科学',
    tags: ['国学', '科技', '哲学'],
    caption: '通其意而存其别。',
    description:
      '以古文赋体展开易学与量子理论的对话。从文献与实验出发，讨论两仪、爻变、感通、数象、中和与未济。',
    notice:
      '本次上线为作者提供的定稿前修订本，正文中的“待核”与核验说明均按原稿保留。',
    footer: 'DIALOGUE & DISTINCTION'
  },
  {
    ...yingxu,
    number: '01',
    en: 'YING XU FU',
    category: '历史与制度',
    tags: ['历史', '社会', '哲学'],
    caption: '天地盈虚，与时消息。',
    description:
      '以赋体为文，以历史为镜。围绕权力与官僚、财政与债务、土地与不动产、阶层流动、治理与信任、数字技术及改革路径展开讨论。',
    footer: 'A STUDY OF CYCLES'
  }
]
export function getBook(slug) {
  return books.find(book => book.slug === slug)
}
export const bookSummaries = books.map(({ chapters, volumes, ...book }) => ({
  ...book,
  chapterCount: chapters.length
}))
