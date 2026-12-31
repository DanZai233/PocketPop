import { worldVoices } from './world.js'
import { classicVoices, drumLabels } from './classic.js'
import { fxLabels } from './fx.js'
import { naturals, sharps } from './keys.js'
// In catalogue order. The performer and effect patches are independent recreations.
const list = [
  ['la', 'MIKU「LA」歌声', '合成 · LA Vocal', '初音 人声 啦'],
  ['limited', 'MIKU 联动限定钢琴', 'Limited Piano', '初音 联名'],
  ['warm', '温暖电钢琴', 'Warm Electric Piano'],
  ['lonely', '寂寞八音盒', 'Lonely Music Box'],
  ['accordion', '复古手风琴', 'Vintage Accordion'],
  ['shamisen', '三味线', 'Shamisen', '三味線 三弦'],
  ['koto', '日本筝', 'Koto', '和琴'],
  ['shakuhachi', '尺八', 'Shakuhachi'],
  ['taiko', '御神乐太鼓组', 'Kagura Taiko'],
  ['distorted', '失真电吉他', 'Distorted Guitar'],
  ['rush', '疾走鼓组', 'Rush Drum Kit'],
  ['brass', '小恶魔铜管', 'Little Devil Brass'],
  ['square', '方波', 'Square Wave'],
  ['triangle', '三角波', 'Triangle Wave'],
  ['calculator', '计算器', 'Calculator'],
  ['pluck', '拨弦音', 'Pluck'],
  ['melt', '融化弦乐', 'Melting Strings'],
  ['violin', '独奏小提琴', 'Solo Violin'],
  ['dream', '梦幻竖琴', 'Dreamy Harp'],
  ['vibes', '颤音琴', 'Vibraphone'],
  ['nylon', '尼龙吉他', 'Nylon Guitar'],
  ['deep', '深海 Pad', 'Deep Sea Pad', '铺底'],
  ['retro', '复古电贝斯', 'Retro Bass', '贝司'],
]
const special = list.map(([id, name, english, keywords]) => ({
  id,
  name,
  english,
  keywords,
  group: '联名乐器',
}))
const chords = [0, 1, 2, 6, 11, 12, 16, 17, 20, 21].map((i) => ({
  ...special[i],
  group: '一键和弦',
  id: 'triad-' + special[i].id,
  base: special[i].id,
}))
// Fresh short prompts for the browser's Chinese and Japanese text-to-speech engines.
export const speech = {
  zhTalk: [
    '咦？',
    '喜欢你们！',
    '今天的舞台我来啦！',
    '听，音乐响起来了！',
    '今天有什么新鲜事呀？',
    '累了就歇会儿吧。',
    '早安，午安，晚安！',
    '你好呀，我是初音未来。',
    '今天也努力了呢！',
    '再来弹一遍嘛！',
    '让舞台变成薄荷色吧！',
    '又有进步啦！',
    '今天一起弹琴呀。',
    '晚安，做个美梦。',
    '真乖，真乖！',
  ],
  jaTalk: [
    'えっ？',
    'みんな、大好き！',
    '今日のステージは私に任せて！',
    'ほら、音楽が聞こえるよ！',
    '今日は何があったの？',
    '疲れたら一休みしよう。',
    'おはよう、こんにちは、こんばんは！',
    'やっほー、初音ミクだよ。',
    '今日もお疲れさま！',
    'もう一回弾いて！',
    'ステージをミント色にしよう！',
    '上手になったね！',
    '一緒に弾こうよ！',
    'おやすみ、いい夢を見てね。',
    'よしよし！',
  ],
  boot: [
    '你好，欢迎来弹琴！',
    '我陪你一起练习。',
    '下次见啦！',
    'こんにちは、ミクだよ！',
    'いつも一緒だよ。',
    'ありがとう、またね！',
  ],
}
const words = [
  '咦',
  '喜欢',
  '舞台',
  '音乐',
  '今天',
  '休息',
  '问候',
  '你好',
  '辛苦',
  '再来',
  '薄荷',
  '进步',
  '弹琴',
  '晚安',
  '真乖',
]
const banks = [
  ['nature', '白噪音', 'Percussion & Nature', '沙锤 雨棍 木鱼 禅音钟 风铃 环境 自然'],
  ['fun', '趣音', 'Arcade Effects', '趣味音 游戏 特效 搓碟 音效'],
  ['zhTalk', '中文语录', 'Chinese', '语音 台词'],
  ['jaTalk', '日文语录', 'Japanese', '语音 日语 台词'],
  ['boot', '开关机问候', 'Greetings', '开机 关机'],
].map(([id, name, english, keywords]) => ({ id, name, english, keywords, group: '音效语音' }))
export function padLabel(id, index) {
  if (id === 'kit' || id === 'rush') return drumLabels[index]
  const n = naturals.indexOf(index)
  const j = n < 0 ? 15 + sharps.indexOf(index) : n
  if (id === 'nature' || id === 'fun') return fxLabels[id][j]
  if (id === 'boot') return ['中1', '中2', '中3', '日1', '日2', '日3'][j % 6]
  if (speech[id]) return words[j % 15]
}
export function bankIndex(i) {
  return naturals.includes(i) ? naturals.indexOf(i) : 15 + sharps.indexOf(i)
}
export const groupNames = ['联名乐器', '一键和弦', '音效语音', '经典乐器', '民族乐器']
export const legacy = [
  'piano',
  'electric',
  'box',
  'marimba',
  'harp',
  'guzheng',
  'guitar',
  'flute',
  'strings',
  'organ',
  'pad',
  'chip',
]
export function assemble(old) {
  const foreign = worldVoices.filter((v) => !special.some((p) => p.id === v.id))
  const other = old
    .filter((v) => v.id !== 'guzheng')
    .concat(
      classicVoices.filter((v) => v.id !== 'rush'),
      [{ id: 'bass', name: '贝斯', english: 'Finger Bass' }],
    )
  return [
    ...special,
    ...chords,
    ...banks,
    ...other.map((p) => ({ ...p, group: '经典乐器' })),
    ...foreign.map((p) => ({ ...p, group: '民族乐器' })),
    // Append, never insert. Existing browsers store their selected patch by index.
    { id: 'chiaki', name: '千亚纪「LA」', english: 'Chiaki · ら', group: '经典乐器', keywords: '人声 啦 歌声 千亞紀 ら 女声 UTAU' },
  ]
}
export function voicedPitches(id, n, index) {
  if (!id.startsWith('triad-')) return [n]
  // Diatonic triads in the active major scale. Accidentals use major triads.
  const d = index % 12
  return [n, n + ([2, 4, 9, 11].includes(d) ? 3 : 4), n + (d === 11 ? 6 : 7)].filter((p) => p < 128)
}
export function say(id, index, volume, notify) {
  const script = speech[id]
  if (!script) return
  const j = bankIndex(index) % script.length,
    text = script[j]
  const lang = id === 'jaTalk' || (id === 'boot' && j >= 3) ? 'ja-JP' : 'zh-CN'
  const fail = () =>
    notify?.('未找到对应的系统语音，请在设备中启用' + (lang === 'ja-JP' ? '日语' : '中文') + '语音。')
  if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
    fail()
    return
  }
  const s = window.speechSynthesis
  s.cancel()
  const u = new SpeechSynthesisUtterance(text)
  const voices = s.getVoices().filter((v) => v.lang.replace('_', '-').toLowerCase() === lang.toLowerCase())
  const selected =
    voices.find((v) => v.localService && /tingting|ting ting|kyoko|xiaoxiao|nanami|mei.jia/i.test(v.name)) ||
    voices.find((v) => v.localService) ||
    voices[0]
  if (selected) u.voice = selected
  u.lang = lang
  u.rate = 1.04
  u.pitch = 1.35
  u.volume = volume
  u.onerror = (e) => {
    if (!['interrupted', 'canceled'].includes(e.error)) fail()
  }
  notify?.(text)
  s.speak(u)
}
