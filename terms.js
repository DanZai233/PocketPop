// Search terms only. The catalogue is responsible for availability and eligibility.
const entries = `
巴赫|巴哈:Bach
贝多芬|贝多文:Beethoven
莫扎特|莫札特:Mozart
肖邦|萧邦|蕭邦:Chopin
维瓦尔第|韦瓦第|韦瓦尔第|韦瓦迪|维瓦尔迪:Vivaldi
柴可夫斯基|柴科夫斯基|老柴:Tchaikovsky
帕赫贝尔|帕海贝尔|帕海贝|帕赫贝勒:Pachelbel
德彪西|德布西|德毕西:Debussy
萨蒂|萨提|萨迪:Satie
海顿:Haydn
舒伯特|舒柏特:Schubert
舒曼:Schumann
勃拉姆斯|布拉姆斯|布拉姆士:Brahms
李斯特:Liszt
比才:Bizet
亨德尔|韩德尔|韩德:Handel|Händel
格里格|葛利格|格利格:Grieg
乔普林|乔普琳|贾普林|乔布林:Joplin
门德尔松|孟德尔颂|门德尔颂:Mendelssohn
杜塞克:Dussek
库劳|库洛:Kuhlau
克莱门蒂|克莱曼蒂:Clementi
佩措尔德|佩佐尔德:Petzold
斯卡拉蒂|史卡拉第:Scarlatti
帕格尼尼|巴格尼尼:Paganini
福雷|佛瑞:Fauré|Faure
德沃夏克|德弗札克:Dvořák|Dvorak
威尔第|威尔迪:Verdi
车尔尼|彻尔尼:Czerny
布格缪勒|布格穆勒|布格米勒|布尔格穆勒|布尔格缪勒|布尔格弥勒:Burgmüller|Burgmuller
巴托克:Bartók|Bartok
拉赫玛尼诺夫|拉赫曼尼诺夫:Rachmaninoff|Rachmaninov
拉威尔:Ravel
斯克里亚宾|斯克里亚冰:Scriabin
圣桑|圣尚:Saint-Saëns|Saint-Saens
小约翰施特劳斯|约翰施特劳斯|施特劳斯|史特劳斯|史特劳斯二世:Strauss
泰勒曼|特勒曼:Telemann
拉莫:Rameau
库普兰:Couperin
霍尔斯特:Holst
塔雷加|泰雷加|塔瑞加:Tarrega|Tárrega
索尔|索耳:Sor
卡尔卡西|卡卡西:Carcassi
朱利亚尼|朱利安尼:Giuliani
卡鲁里:Carulli
迪亚贝利|迪阿贝里|狄亚贝里:Diabelli
蒙特威尔第|蒙台威尔第:Monteverdi
里姆斯基科萨科夫|林姆斯基高沙可夫:Rimsky-Korsakov
古诺:Gounod
普契尼:Puccini
瓦格纳|华格纳:Wagner
苏萨:Sousa
普赛尔|珀塞尔:Purcell
包凯利尼|博凯里尼:Boccherini
罗西尼:Rossini
布克斯特胡德:Buxtehude
传统民谣|传统民歌|民谣|民歌:Traditional
佚名|匿名:Anonymous

D大调卡农|D调卡农|卡农|卡侬:Canon in D|Canon|Kanon
土耳其进行曲|土耳其回旋曲|土耳其行进曲|土耳其曲:Rondo Alla Turca|Alla Turca|KV 331|Turkish March
小星星变奏曲|小星星变奏|一闪一闪小星星|小星星|星星变奏曲:Ah Vous Dirai-Je Maman|KV 265|Twinkle Twinkle Little Star
欢乐颂|快乐颂|欢乐歌:Ode to Joy|An die Freude|Ode an die Freude
月光奏鸣曲|月光钢琴奏鸣曲|月光奏鸣:Moonlight|Mondscheinsonate|Op. 27 No. 2
月光曲|月光:Clair de Lune|Moonlight|Mondscheinsonate
四季春天|四季春|春天|春:Primavera|Spring
四季夏天|四季夏|夏天|夏:Summer|L'Estate|Estate
四季秋天|四季秋|秋天|秋:Autumn|Autunno|Autumno
四季冬天|四季冬|冬天|冬:Winter|Inverno
四季协奏曲|四季:The Seasons|Four Seasons|Le quattro stagioni|Vivaldi Primavera|Vivaldi Summer|Vivaldi Autumn|Vivaldi Winter
致爱丽丝|致爱丽斯|给爱丽丝|献给爱丽丝|给爱丽斯|爱丽丝|爱丽斯:Für Elise|Fur Elise|WoO 59
命运交响曲|命运:Beethoven Symphony No. 5|Beethoven Op. 67
英雄交响曲:Eroica|Beethoven Op. 55
悲怆奏鸣曲|悲怆钢琴奏鸣曲|悲怆:Pathétique|Pathetique
热情奏鸣曲|热情:Appassionata
暴风雨奏鸣曲|暴风雨:Tempest|Beethoven Sonata No. 17
G大调弦乐小夜曲|弦乐小夜曲|G大调小夜曲:Eine Kleine Nachtmusik|KV 525
小夜曲:Serenade|Nachtmusik|Ständchen
魔笛:Zauberflöte|Magic Flute
费加罗的婚礼|费加罗婚礼:Figaro
唐璜|唐乔望尼:Don Giovanni
降E大调夜曲:Nocturne Op. 9 No. 2|Nocturne E flat major
革命练习曲|革命:Chopin Op. 10 No. 12|Revolutionary Etude
黑键练习曲|黑键:Chopin Op. 10 No. 5|Black Key Etude
幻想即兴曲:Fantaisie-Impromptu|Chopin Op. 66
一分钟圆舞曲|小狗圆舞曲|小狗华尔兹:Minute Waltz|Chopin Op. 64 No. 1
雨滴前奏曲|雨滴:Chopin Op. 28 No. 15|Raindrop Prelude
离别练习曲|离别曲:Chopin Op. 10 No. 3|Tristesse
第一叙事曲:Première Ballade|Ballade No. 1
匈牙利舞曲:Hungarian Dance|Ungarische Tänze
鳟鱼|鳟鱼之歌:Forelle|Trout
野玫瑰:Heidenröslein
魔王:Erlkönig|Erlkonig
致音乐:An die Musik
圣母颂|圣母玛利亚:Ave Maria
死神与少女:Der Tod und das Mädchen
音乐瞬间|乐兴之时:Moments Musicaux|Moment Musical
军队进行曲|军事进行曲:Marches militaires|Marche militaire|Military March
摇篮曲|催眠曲:Wiegenlied|Lullaby|Berceuse
梦幻曲|梦幻:Träumerei|Traümerei|Traumerei
童年情景|童年情景组曲:Kinderscenen|Kinderszenen|Scenes from Childhood
少年曲集|少年钢琴曲集|青少年曲集:Album pour la jeunesse|Album for the Young
快乐的农夫|快乐农夫:Le gai laboureur|Happy Farmer
安慰曲|安慰:Consolation
爱的梦|爱之梦:Liebestraum
结婚进行曲|婚礼进行曲:Wedding March|Marche Nuptiale|Bridal Chorus
无词歌:Lieder ohne Worte|Lied Ohne Worte|Song Without Words
仲夏夜之梦:Sommernachtstraum|Midsummer Night
天鹅湖:Swan Lake
木偶兵进行曲|木头兵进行曲|木马兵进行曲:March of the Wooden Soldiers
古老的法国歌曲|古老的法兰西歌曲|古老的法国歌:Old French Song
清晨祈祷|晨祷:Morning Prayer
胡桃夹子|胡桃钳:Nutcracker|Casse-noisette
蓝色多瑙河|蓝色的多瑙河:Blue Danube|blauen Donau
卡门:Carmen
在山魔王的宫殿里|山魔王的宫殿|山魔王:Hall of the Mountain King
培尔金特|皮尔金特|皮尔金特组曲:Peer Gynt
晨景:Morning Mood|Morgenstimmung|Morning
野蜂飞舞|大黄蜂的飞行:Bumblebee|Bumble Bee
演艺人|娱乐者|艺人:Entertainer
枫叶拉格|枫叶拉格泰姆:Maple Leaf Rag
练声曲:Vocalise
奇异恩典|奇恩异典|惊人恩典:Amazing Grace
平安夜:Silent Night|Stille Nacht
铃儿响叮当|铃声多美妙:Jingle Bells
友谊地久天长|友谊万岁:Auld Lang Syne
绿袖子:Greensleeves
吉诺佩蒂|裸体舞曲:Gymnopédie|Gymnopedie
格诺西安|玄秘曲:Gnossienne
阿拉伯风格曲|阿拉伯花纹|阿拉伯风|阿拉伯式曲:Arabesque
贝加摩组曲:Suite Bergamasque
坦诉|坦白|坦率:La Candeur
清澈的溪流|清澈的小溪:Le Courant Limpide
牧歌|田园曲:Pastorale
狩猎:La Chasse
娇嫩的花|娇嫩的花朵:Tendre Fleur
哥德堡变奏曲|戈德堡变奏曲|哥德堡变奏:Goldberg|BWV 988
勃兰登堡协奏曲|布兰登堡协奏曲:Brandenburg
平均律钢琴曲集|平均律:Well Tempered Clavier|Wohltemperierte Klavier|WTC
G弦上的咏叹调|G弦之歌:Air on the G String|BWV 1068
G大调小步舞曲:Menuet in G|Minuet in G|BWV Anh. 114
十二平均律:Well Tempered Clavier|WTC
无伴奏大提琴组曲:Cello Suite|Suite for Solo Cello
D小调托卡塔与赋格|D小调托卡塔和赋格:BWV 565|Toccata and Fugue D Minor

夜曲:Nocturne|Notturno
舞曲:Dance|Tanz|Danse
华尔兹|圆舞曲:Waltz|Valse|Walzer|Vals
小步舞曲|小步舞:Minuet|Menuet
钢琴奏鸣曲|奏鸣曲:Sonata|Sonate
小奏鸣曲:Sonatina|Sonatine
交响曲|交响乐:Symphony|Sinfonie|Symphonie
协奏曲:Concerto|Konzert
练习曲:Etude|Étude|Study|Studie
前奏曲:Prelude|Prélude|Praeludium
赋格曲|赋格:Fugue|Fuge|Fuga
即兴曲:Impromptu
变奏曲|变奏:Variations|Variationen
诙谐曲|谐谑曲:Scherzo
叙事曲:Ballade
波兰舞曲|波罗乃兹:Polonaise
玛祖卡舞曲|马祖卡|玛祖卡:Mazurka
进行曲:March|Marsch
序曲:Overture|Ouverture
狂想曲:Rhapsody|Rhapsodie
回旋曲:Rondo|Rondeau
小品|小品曲:Bagatelle|Pièce
创意曲|二部创意曲:Invention
三部创意曲:Sinfonia
幻想曲:Fantasia|Fantasy|Fantasie|Fantaisie
组曲:Suite
咏叹调:Aria|Air
浪漫曲:Romance|Romanze
船歌:Barcarolle|Gondellied
托卡塔:Toccata
间奏曲:Intermezzo
大调:Major|Dur
小调:Minor|Moll
安魂曲:Requiem
二重奏:Duet|Duo
三重奏:Trio
四重奏:Quartet|Quartett
钢琴:Piano
小提琴:Violin
大提琴:Cello
吉他:Guitar|Guitare
长笛:Flute
管风琴:Organ
快板:Allegro
柔板:Adagio
行板:Andante
广板:Largo
急板:Presto
`

const scriptPairs =
  '亞亚 倫伦 儂侬 兒儿 劇剧 協协 呂吕 喬乔 嘆叹 國国 圓圆 夢梦 夾夹 娛娱 嬌娇 宮宫 庫库 廣广 徹彻 愛爱 愴怆 應应 搖摇 敘叙 時时 楓枫 樂乐 歡欢 歲岁 無无 熱热 爾尔 牀床 獵猎 獻献 瑪玛 甯宁 畢毕 異异 當当 盧卢 禮礼 禱祷 紋纹 納纳 絃弦 組组 結结 絕绝 給给 統统 絲丝 綠绿 維维 練练 繆缪 羅罗 義义 習习 聖圣 聲声 與与 興兴 華华 萬万 葉叶 蕭萧 薩萨 藍蓝 藝艺 蘇苏 蘭兰 號号 裏里 裡里 訴诉 訶诃 詞词 詠咏 誼谊 調调 諧谐 諾诺 謔谑 謝谢 謠谣 變变 讓让 貝贝 費费 賈贾 賦赋 車车 軍军 農农 進进 運运 達达 鄉乡 鄧邓 鈴铃 鉗钳 鋼钢 鍵键 鏡镜 鐘钟 長长 門门 閃闪 間间 隊队 離离 韋韦 韓韩 響响 頌颂 頓顿 頭头 風风 飛飞 馬马 驚惊 體体 魚鱼 魯鲁 鮑鲍 鱒鳟 鳴鸣 鵝鹅 麗丽 黃黄 齊齐'.split(
    ' ',
  )
const toCN = new Map(scriptPairs.map((pair) => [...pair]))
const tidy = (v) =>
  [...String(v ?? '').normalize('NFKC')]
    .map((c) => toCN.get(c) || c)
    .join('')
    .trim()
const library = new Map()
for (const line of entries.trim().split('\n').filter(Boolean)) {
  const [names, variants] = line.split(':')
  for (const name of names.split('|')) library.set(tidy(name).toLowerCase(), variants.split('|'))
}
function numberOf(text) {
  const digit = (n) => '〇一二三四五六七八九'.indexOf(n)
  if (/^[0-9]+$/.test(text)) return Number(text)
  if (!text.includes('十')) return digit(text)
  const [tens, units] = text.split('十')
  return (tens ? digit(tens) : 1) * 10 + (units ? digit(units) : 0)
}
const names = [...library.keys()].sort((a, b) => b.length - a.length)
const han = /[\u3400-\u9fff]/
const shortcuts = {
  'twinkle twinkle little star': '小星星',
  'turkish march': '土耳其进行曲',
  'moonlight sonata': '月光奏鸣曲',
  'four seasons': '四季',
  'fur elise': '致爱丽丝',
  'fuer elise': '致爱丽丝',
  'canon in d': '卡农',
}
const clean = (s) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
const spaced = (s) => s.replace(/\s+/g, ' ').trim()
const alternatives = (a) => [...new Set(a.map(spaced).filter(Boolean))]

// AND the words in a single result. OR the alternatives. Preserve both title
// and composer when a single query contains both, including without spaces.
export function expandQuery(q) {
  let source = spaced(tidy(q).replace(/[《》「」『』〈〉·•【】()]/g, ' '))
  if (!source) return []
  if (!han.test(source)) {
    const alias = Object.hasOwn(shortcuts, clean(source)) ? shortcuts[clean(source)] : null
    return alias ? alternatives([source, ...library.get(alias)]) : [source]
  }
  source = source.replace(/\s*[-–—:,，。]\s*/g, ' ').replace(/([\u3400-\u9fff])\s+(?=[\u3400-\u9fff])/g, '$1')
  source = source
    .replace(
      /第?([1-4一二三四])乐章/g,
      (_, n) => ' ' + numberOf(n) + ['', 'st', 'nd', 'rd', 'th'][numberOf(n)] + ' Movement ',
    )
    .replace(
      /第([一二三四五六七八九]?十[一二三四五六七八九]?|[一二三四五六七八九]|\d+)(?:号|首)?/g,
      (_, x) => ' No. ' + numberOf(x) + ' ',
    )
    .replace(/作品(?:号)?\s*(?=\d)/g, ' Op. ')
    .replace(/([A-Ga-g])\s+(?=[大小]调|调卡农)/g, '$1')
  const lower = source.toLowerCase()
  let results = [''],
    pending = ''
  function append(parts) {
    results = results.flatMap((left) => parts.map((part) => spaced(left + ' ' + part))).slice(0, 24)
  }
  for (let i = 0; i < source.length; ) {
    const alias = names.find((key) => lower.startsWith(key, i))
    if (!alias) {
      pending += source[i++]
      continue
    }
    if (pending.trim()) append([pending])
    pending = ''
    append(library.get(alias))
    i += alias.length
  }
  if (pending.trim()) append([pending])
  return alternatives(
    results.map((x) => x.replace(/\b(Chopin|Beethoven|Vivaldi|Mozart|Bach)\s+\1\b/gi, '$1')),
  )
}

function searchable(value) {
  return spaced(
    clean(tidy(value))
      .replace(/\bopus(?=[\s.\d])/g, 'op')
      .replace(/\bk\.?\s*(?=\d)/g, 'kv ')
      .replace(/[^a-z0-9\u3400-\u9fff]+/g, ' ')
      .replace(/([a-z])([0-9])/g, '$1 $2')
      .replace(/([0-9])([a-z])/g, '$1 $2'),
  )
}

// Compile once when filtering a large catalogue.
export function compileQuery(q) {
  const tests = alternatives([tidy(q), ...expandQuery(q)])
    .map(searchable)
    .filter(Boolean)
    .map((s) => s.split(' '))
  return (rowText) => {
    const txt = ' ' + searchable(rowText) + ' '
    return tests.some((words) =>
      words.every((w) => (w.length < 3 || /^\d+$/.test(w) ? txt.includes(' ' + w + ' ') : txt.includes(w))),
    )
  }
}
export function matchQuery(rowText, q) {
  return compileQuery(q)(rowText)
}
