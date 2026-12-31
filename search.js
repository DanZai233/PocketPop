import { compileQuery } from './terms.js'
import { catalog } from './catalog.js'
const known = new Map(catalog.map((x) => [x.id, x]))
const translated = {
  1013: 'F 大调波兰舞曲',
  1780: 'D 小调托卡塔与赋格',
  203: '阿拉伯风格曲',
  23: '枫叶拉格',
  941: '命运交响曲 · 第一乐章',
  1437: '命运交响曲 · 第二乐章',
  743: '革命练习曲',
  926: '黑键练习曲',
  511: 'B 小调圆舞曲',
  914: 'C 大调练习曲',
  489: '竖琴练习曲',
  2167: '圣母颂',
  2032: '晨祷',
  354: '异国和异国的人们',
  1555: '野玫瑰',
  1556: '流浪者',
  1544: '死神与少女',
  1550: '春日',
  1899: '菠萝拉格',
  2014: '小矮人进行曲',
  1042: 'C 小调前奏曲与赋格',
  1741: '威尼斯船歌',
  1380: '第 25 号交响曲 · 第一乐章',
  1381: '第 25 号交响曲 · 第二乐章',
  1379: 'C 大调钢琴奏鸣曲',
  218: '牧歌',
  214: '天真烂漫',
  215: '进步',
  216: '清澈的溪水',
  217: '优美',
  220: '狩猎',
  221: '娇嫩的花',
  223: '再会',
  224: '安慰',
  227: '叙事曲',
  1509: '暴风雨奏鸣曲 · 第一乐章',
  1510: '暴风雨奏鸣曲 · 第二乐章',
  299: '悲怆奏鸣曲 · 第一乐章',
  296: '悲怆奏鸣曲 · 第三乐章',
  937: '热情奏鸣曲 · 第三乐章',
  1551: '降 E 大调即兴曲',
  1193: '降 G 大调即兴曲',
  1192: 'C 小调即兴曲',
  1552: '降 A 大调即兴曲',
  781: '特罗尔豪根的婚礼',
  588: '献词',
  2210: '献词 · 低声部',
  2247: '声乐练习曲第 1 首',
  364: '震怒之日',
  904: '小步舞曲',
  76: 'G 小调小步舞曲',
  79: '风笛舞曲',
}
const composers = {
  'J. S. Bach': '巴赫',
  'F. Schubert': '舒伯特',
  'F. F. Chopin': '肖邦',
  'L. V. Beethoven': '贝多芬',
  'W. A. Mozart': '莫扎特',
  'S. Joplin': '乔普林',
  'R. Schumann': '舒曼',
  'C. Czerny': '车尔尼',
  'J. F. F. Burgmüller': '布格缪勒',
  'E. Grieg': '格里格',
  'G. F. Handel': '亨德尔',
  'G. Verdi': '威尔第',
  'C. Gounod': '古诺',
  'D. Scarlatti': '斯卡拉蒂',
  'J. Brahms': '勃拉姆斯',
  'P. I. Tchaikovsky': '柴可夫斯基',
  'F. Mendelssohn-Bartholdy': '门德尔松',
  'G. Fauré': '福雷',
  'F. J. Haydn': '海顿',
  Traditional: '传统民谣',
}
const top = [
  1013, 743, 931, 941, 75, 23, 203, 1778, 1551, 1780, 354, 504, 2167, 1888, 1379, 926, 2014, 1555, 2080, 263,
  2032, 61, 1899,
]
const flat = (s) =>
  s
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[^a-z0-9\u3400-\u9fff]/g, '')
export function decorate(p) {
  const id = Number(p.id.slice(8)),
    old = known.get(p.id)
  const title = old?.title || translated[id] || p.title
  const composer = old?.composer || composers[p.composer] || p.composer
  const aliases = [old?.aliases, p.title, p.composer, p.opus, p.instrument].filter(Boolean).join(' ')
  const order = top.indexOf(id)
  return {
    ...p,
    title,
    composer,
    aliases,
    duration: old?.duration || p.duration,
    sourceUrl: 'https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=' + id,
    sort: order < 0 ? (title !== p.title ? 50 : p.instrument?.includes('Piano') ? 70 : 100) : order,
  }
}
export function searchRows(rows, query, page = 1, size = 20) {
  const text = query.trim(),
    key = flat(text),
    match = compileQuery(text)
  const matches = []
  for (const p of rows) {
    const target = [p.title, p.composer, p.aliases].join(' ')
    let rank = p.sort || 0
    if (text) {
      if (!key) continue
      const a = flat(p.title),
        b = flat(p.composer)
      if (a === key) rank -= 500
      else if (a.includes(key)) rank -= 300
      else if (b === key) rank -= 170
      else if (flat(target).includes(key)) rank -= 130
      else if (!match(target)) continue
    }
    matches.push({ p, rank })
  }
  const start = (page - 1) * size
  const items = matches
    .sort((a, b) => a.rank - b.rank)
    .slice(start, start + size)
    .map(({ p }) => {
      const { path, sort, ...item } = p
      return item
    })
  return { items, page, total: matches.length, available: rows.length, more: matches.length > start + size }
}
