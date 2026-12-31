import React, { useRef, useState } from 'react'
import { Check, Volume2, Search, AudioLines } from 'lucide-react'
import { voices } from './synth.js'
import { fxLabels } from './fx.js'
import { groupNames } from './banks.js'

const info = {
  联名乐器: '按联名款清单排列。LA 为实时合成人声，其他乐器采用采样或合成仿真。',
  一键和弦: '按下一个键就能弹出三和弦。自然音按当前大调配和弦，半音配大三和弦。',
  音效语音: '选好音效组后直接按键。语录和问候由设备的中日文语音朗读，内容为仿写。',
  经典乐器: '钢琴、吉他和电子音色等。选择架子鼓后，每个键对应一件打击乐器。',
  民族乐器: '拨弦、拉弦和吹管乐器。试试琵琶的拨弦声和竹笛的气息变化。',
}
export default function VoicePicker({ s, close }) {
  const active = voices[s.voice]
  const [group, select] = useState(
    active.group === '经典乐器' && active.id === 'piano' ? '联名乐器' : active.group,
  )
  const [query, search] = useState('')
  const [audition, listen] = useState(-1)
  const list = useRef(null),
    timer = useRef(null)
  const clean = (t) => t.toLowerCase().replace(/[\s「」]/g, '')
  const key = clean(query)
  const rows = voices
    .map((v, i) => ({ ...v, i }))
    .filter((v) =>
      key
        ? clean([v.name, v.english, v.keywords, v.group, ...(fxLabels[v.id] || [])].join(' ')).includes(key)
        : v.group === group,
    )
  function test(i) {
    clearTimeout(timer.current)
    s.preview(i)
    listen(i)
    timer.current = setTimeout(() => listen(-1), 690)
  }
  return (
    <div className="picker">
      <label className="search">
        <Search />
        <input
          type="search"
          value={query}
          onChange={(e) => {
            search(e.target.value)
            list.current.scrollTop = 0
          }}
          placeholder="搜索音色，如 LA、三味线、钢琴"
        />
      </label>
      <div className="sound-groups">
        {groupNames.map((g) => (
          <button
            key={g}
            aria-pressed={!key && g === group}
            onClick={() => {
              select(g)
              search('')
              list.current.scrollTop = 0
            }}
          >
            {g}
          </button>
        ))}
      </div>
      <div className="picker-title">
        <b>
          {key ? '搜索结果' : group} · {rows.length}
        </b>
        <span>点喇叭试听，点名称选用</span>
      </div>
      <div ref={list} className="voice-grid">
        {rows.map((v) => (
          <div key={v.id} className={'patch ' + (v.i === s.voice ? 'selected' : '')}>
            <button
              className={'listen ' + (audition === v.i ? 'audition' : '')}
              title={'试听' + v.name}
              aria-label={'试听' + v.name}
              onClick={() => test(v.i)}
            >
              {audition === v.i ? <AudioLines /> : <Volume2 />}
            </button>
            <button
              className="patch-label"
              title={v.name}
              aria-pressed={s.voice === v.i}
              onClick={() => {
                s.setVoice(v.i)
                close()
              }}
            >
              <b>{v.name}</b>
              <small>
                {v.base ? '和弦 · ' : ''}
                {v.english}
              </small>
            </button>
            {v.i === s.voice && <Check size={15} className="mark-on" />}
          </div>
        ))}
        {!rows.length && <div className="blank">没有找到这个音色，试试乐器名称。</div>}
      </div>
      <div className="sound-info">
        <span>{key ? '跨类别搜索，选择后即可在琴键上演奏。' : info[group]}</span>
        {group === '音效语音' && !key && (
          <span>白噪音的大键对应清单中的 15 项，小键为补充的 10 种自然音。趣音将 Miku 和搓碟分开。</span>
        )}
      </div>
    </div>
  )
}
