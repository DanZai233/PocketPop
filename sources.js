// Mutopia's record layout is fixed-width by line number. Only read the public
// metadata columns and never forward contact fields, URLs or raw HTML.
export const project = 'https://www.mutopiaproject.org'
export const indexURL = project + '/datafiles/musiccache.dat'
export const cdn =
  'https://cdn.jsdelivr.net/gh/Defiance99/midi-catalog@13ce97715dc0048b5a6fa6619e3fbd34c571d38c/'
const safeText = (s = '') =>
  s
    .replace(/<[^>]*>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&[lr]squo;/g, '’')
    .replace(/&#(\d{2,5});/g, (_, n) => String.fromCharCode(Number(n)))
    .trim()
    .slice(0, 450)
function historical(source) {
  if (
    /https?:|unknown|other (sources|editions)|1791-1857|1845-1918|new arrangement|adaptation|transcribed by ear|modern|reprint|revised in/i.test(
      source,
    )
  )
    return false
  // The Bach-Gesellschaft Ausgabe was published in Leipzig, 1851–1899.
  if (/^(Bach-Gesellschaft( Ausgabe IMSLP)?|Bach Gesselschaft)$/i.test(source)) return true
  if (/^(Collection Litolff|B\. Schott's Söhnen|P\.J\. Tonger Musik Verlag), 19th century$/i.test(source))
    return true
  const edition = source.replace(/\bplates?\s+[\w.\-–]+/gi, '')
  const years = [...edition.matchAll(/(?:^|[^\d])((?:1[5-9]|20)\d\d)(?!\d)/g)].map((m) => Number(m[1]))
  return years.length > 0 && years.every((y) => y <= 1930)
}
const safePart = (s) => /^[a-z0-9_-][a-z0-9._-]*$/i.test(s) && !s.includes('..')
export function readIndex(text) {
  const pieces = []
  for (const block of text.replace(/\r/g, '').split('**********\n').slice(1)) {
    const a = block.split('\n')
    if (
      a[22] !== 'Public Domain' ||
      !/^\d{1,7}$/.test(a[0]) ||
      !a[12]?.trim() ||
      !a[4].endsWith('.mid') ||
      !a[1].endsWith('/')
    )
      continue
    const parts = [...a[1].slice(0, -1).split('/'), a[2], a[4]]
    if (!parts.every(safePart)) continue
    const edition = safeText(a[21])
    if (
      !historical(edition) ||
      /Olson|new arrangement|adaptation|modern|20[012]\d/i.test(a[20] + a[13]) ||
      /19[4-9]\d|20\d\d/.test(a[17])
    )
      continue
    const born = a[13].match(/\((?:c\.\s*)?(\d{4})/)
    if (born && Number(born[1]) >= 1915) continue
    pieces.push({
      id: 'mutopia-' + a[0],
      title: safeText(a[12]),
      composer: safeText(a[13])
        .replace(/\s*\([^()]*\)\s*$/, '')
        .trim(),
      opus: safeText(a[14]),
      instrument: safeText(a[16]),
      edition,
      typesetter: safeText(a[24]),
      path: parts.join('/'),
    })
  }
  return pieces
}
