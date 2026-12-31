import React from 'react'

const ink = {
  '#': '#211e3f',
  g: '#454569',
  s: '#77779c',
  l: '#d5dbf9',
  w: '#ffffff',
  p: '#ff3675',
  P: '#ff8da6',
  r: '#b92e5d',
  f: '#fff1dc',
  o: '#ffbe9d',
  c: '#ff8c89',
}
const ramps = {
  mint: ['1a4665', '117d91', '16b6b5', '2dded0', '6cf8e1', 'befff1'],
  sakura: ['70365f', 'b14c7b', 'e6769b', 'ffa5be', 'ffcedc', 'fff0ea'],
  lilac: ['4d397e', '7257b6', '9c74ea', 'bc96ff', 'dec2ff', 'faefff'],
  night: ['293582', '385cc3', '438af0', '5eafff', '99deff', 'c7f8ff'],
  cream: ['80422b', 'c56232', 'f29545', 'ffc559', 'ffe386', 'fff7cf'],
}

const pixels = `
....................###########....................
..........#####..###TTTTTTTTTTT###..#####..........
.......###pppr###TTTTTttttttttTTTT###rppp###.......
.....##Tt#pp###TTTttttttttttttttTTmm###pp#tT##.....
....#TTt#pp##TTTTTttttttmmtttttttttmmb##pp#tTT#....
...#LLTt#pp#TTTTTttttttttmmtttttttttmmb#pp#tTLL#...
...#LTT#pp#TTLLLTTttttttttttttttttmmmmb#g#p#TTL#...
..#TTtt#p#TLLwwLLTtTLTtttttttttttTLLTmmB##p#ttTT#..
..#Tttt#p#TLwwLLTttTttttttttttttttTLTmmbB#p#tttT#..
..#ttmmb##TLLTTTtttmmtttttttmttttttttmmbB##bmmtt#..
.#TtmmbbB#TtttttttmBmtttttttmBtttttttmmmbBBbbmmtT#.
.#TtmmbB##ttttmttmb#mttttttmbBbmttttttmmbB#BbmmtT#.
.#tmmbbB####ttmbtmBfobmttttmbBfobmtbtmm####Bbbmmt#.
.#tmmbB##sg#tmbtmBffo#bttttmb#ffo#bmbtm#gs##Bbmmt#.
.#tmmbB#sgg#tmbmBffffo#bttmbB#fffo#Bbtm#ggs#Bbmmt#.
.#tmmb#sg#g#tmbBfffffff#bmbB#ffffffBbtm#g#gs#bmmt#.
.#tmmm#g#pg#tmBff####ffo#bB#ff####ffBtm#gp#g#mmmt#.
.#tmmt#g#pg#tmB#######fffo#ff#######Btm#gp#g#tmmt#.
.#tmmt#g#pg#tmBf#wwgB#fffffff#wwgB#fBtm#gp#g#tmmt#.
.#Ttmm#g#pg#tmBf#wwbB#fffffff#wwbB#fBtm#gp#g#mmtT#.
.#Ttmm#g#pg#tmBf#gbtm#fffffff#gbtm#fBtm#gp#g#mmtT#.
.#Ttmm#gg#g#tmBf#bTwT#fffffff#bTwT#fBtm#g#gg#mmtT#.
.#TtmmT#ggg#mmb#f#mm#ff#fff#ff#mm#f#bmm#ggg#TmmtT#.
.#TtmttT####bmmcPcffffff###ffffffcPc###b####ttmtT#.
.#ttmTTLLTTm#b#oofffffffffffffffffo#ff##f#LLTTmtt#.
.#ttmTTLwLTTm##oofffffffffffffffff##ff#ff#LTTTmtt#.
.#ttmtTTLLTTmbB####oofffffffffoo##foffff#LLTTtmtt#.
.#ttmtTTTTTtmbB#..################ffffff#TTTTtmtt#.
.#ttmttTTTttmbB#..#oo#wl#m#lw#oo##ofooo#tTTTttmtt#.
#TttmtttTtttmbB#.#ffo#ww#m#ww#off#ttttt#ttTtttmttT#
#TttmtttttttmbB##tto#lww#m#wwl#oo#gggsg#ttttttmttT#
#TttmmbttttmmbB#gttt#lww#m#wwl#t#ggggsg#ttttbmmttT#
#tttmtbttttmbB##sggt#lww#m#wwl##ggggsg#mmtttbtmttt#
#tttmtbtttmmbB#sgggg#lwl#t#lwl##gggsg#bmmtttbtmttt#
#mtmtmbmttmmbB#gggg##ll#ttt#ll##gggg#Bbmmttmbmtmtm#
#mtmtmbmttmmbB#tttt###mm###mm##g#####Bbmmttmbmtmtm#
#btmtmbbmttmbB#ffo###sg#g#g#gsg###..#Bbmttmbbmtmtb#
#btmtmbBbttmB#.###ggsg#g#g#g#gsgg#...#BmttbBbmtmtb#
#mbmtmb#Bmmmb#..#ggsg#g#g#g#g#gsgg#..#bmmmB#bmtmbm#
#mbttmbB#Bmmmb#.#tmmtmtmmtmmtmtmmt#.#bmmmB#Bbmttbm#
#BbttmmbB#BmmmB#####################BmmmB#BbmmttbB#
#BbttmmmbB######....#fof#.#fof#..##.#####BbmmmttbB#
.#Bbttmmmb#.........#ffo#.#off#.#gs#....#bmmmttbB#.
..#Bbtmmmb#..pp.pp..#ttt#..#ttt#ggt#...#bmmmmtbB#..
...##Bbbmm#.pPwpPpp.#ggg#..#gggggtt#...#mmmbbB##...
.....######.pwPpppr.#ggg#...#gggtm#....#######.....
............ppppppr.#sgg#....#####.................
.............ppppr..#ttm#..........................
..............ppr..######..........................
...............r...................................
`

// Merge horizontal runs into one layer per color.
const paths = {}
pixels
  .trim()
  .split('\n')
  .forEach((row, y) => {
    for (const { 0: run, index: x } of row.matchAll(/([^.])\1*/g)) {
      const c = run[0]
      paths[c] = (paths[c] || '') + `M${x} ${y}h${run.length}v1h-${run.length}z`
    }
  })

const rim =
  'M22 -1.8 a3.5 3.5 0 0 1 7 0 C34 -2 36 -1 39 -1 Q48 -1 50 6 Q52 11 52 23 L53 38 Q53 47.8 41 47.8 Q38 47.8 37 46 Q35 48 32 48 Q28 48 27 49 Q25 51 22 51 Q20 51 18 50 Q15 54 12 50 Q10 48 7 48 Q-2 47 -2 38 L-1 15 Q-1 2 7 0 Q11 -1.5 16 -1 Q19 -2 22 -1.8 M25.5 -3.5a1.35 1.35 0 1 0 0 2.7a1.35 1.35 0 1 0 0 -2.7'

export default function Charm({ skin = 'mint' }) {
  const tones = ramps[skin] || ramps.mint
  return (
    <svg
      width="100%"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="-2 -5.5 55 58"
      style={{ display: 'block' }}
      aria-hidden="true"
      focusable="false"
    >
      <path d={rim} fill="white" fillRule="evenodd" />
      <g shapeRendering="crispEdges">
        {Object.entries(paths).map(([symbol, d]) => {
          const color = ink[symbol] || '#' + tones['BbmtTL'.indexOf(symbol)]
          return <path key={symbol} fill={color} d={d} />
        })}
      </g>
    </svg>
  )
}
