export const themes = {
  mint: '未来薄荷',
  sakura: '樱花粉',
  cream: '奶油橘',
  lilac: '香芋紫',
  night: '午夜蓝',
}
const syllables = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
const steps = ['1', '♯1', '2', '♯2', '3', '4', '♯4', '5', '♯5', '6', '♯6', '7']
export const pitch = (n) => syllables[n % 12]
export const oct = (n) => Math.floor(n / 12) - 1
export const name = (n) => pitch(n) + oct(n)
export const digit = (i) => steps[i % 12]
export const clamp = (v, min, max) => Math.min(Math.max(v, min), max)
export const naturals = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21, 23, 24]
export const keyLetters = 'QWERTASDFGZXCVB'
export const sharps = [1, 3, 6, 8, 10, 13, 15, 18, 20, 22]
const halfLetters = '124567890-'
export const pads = Array.from({ length: 25 }, (_, i) => {
  const small = sharps.includes(i)
  const ix = naturals.indexOf(small ? i + 1 : i)
  const [row, col] = [Math.floor(ix / 5), ix % 5]
  const label = small ? halfLetters[sharps.indexOf(i)] : keyLetters[ix]
  const code = small ? (label === '-' ? 'Minus' : 'Digit' + label) : 'Key' + label
  return { i, small, code, label, row, col }
})
export const keymap = Object.fromEntries(pads.map((p) => [p.code, p.i]))
export function fit(value, root) {
  const i = value - root
  return i < 0 ? ((i % 12) + 12) % 12 : i > 24 ? ((i - 1) % 12) + 13 : i
}
export function pretty(i, root, labels) {
  if (labels === 'keys') return pads[i].label
  if (labels === 'numbers') return digit(i) + ['', '̇', '̈'][Math.floor(i / 12)]
  return name(root + i)
}
export const clock = (s) =>
  String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(Math.floor(s % 60)).padStart(2, '0')
