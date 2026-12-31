import React, { useState, useRef, useEffect, useMemo } from 'react'
import { createRoot } from 'react-dom/client'
import {
  BookOpen,
  Check,
  ChevronDown,
  CircleHelp,
  Download,
  ExternalLink,
  FileMusic,
  FolderOpen,
  Keyboard,
  ListMusic,
  Link2,
  LoaderCircle,
  Maximize,
  Minus,
  Music,
  Music2,
  Palette,
  Pause,
  Piano,
  Play,
  Plus,
  Power,
  Repeat2,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Square,
  Trash2,
  Target,
  Upload,
  Usb,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { themes, pretty, clamp, fit, name, clock, digit, pitch } from './keys'
import { voices } from './synth'
import { getResults, fetchMidi } from './online'
import { fileInfo, localResults, discover, onlineTitles, titleMatch, aigeiLink } from './anime'
import { publicScores, shareLink, sharedItem, validPublicId, midiLink } from './publicLibrary'
import { useStudio } from './studio'
import { useKeyboardScreen } from './fullscreen'
import { saveFile, drill, parse } from './music'
import Device, { Mark } from './device'
import VoicePicker from './VoicePicker'
import './style.css'
import './device.css'
import './mobile.css'
import './fullscreen.css'
function Metronome() {
  return (
    <svg
      className="lucide"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M15.4 6 14 2h-4L4 21h16l-2.6-8.5M6 16h12M12 16l8-12m-4.5 3 3 2" />
    </svg>
  )
}
function Midi() {
  return (
    <svg viewBox="0 0 24 24" className="lucide" fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="12" cy="12" r="9.8" />
      <path d="M10 21v-3h4v3" />
      {[0, 1, 2, 3, 4].map((i) => (
        <circle
          key={i}
          transform={`rotate(${i * 45 - 90} 12 12)`}
          cx="12"
          cy="6.3"
          r="1.28"
          fill="currentColor"
          stroke="none"
        />
      ))}
    </svg>
  )
}
const modes = [
  ['play', '自由演奏', Piano],
  ['practice', '琴谱跟练', BookOpen],
  ['library', 'MIDI 曲库', ListMusic],
]
function Header({ s, expand }) {
  const connected = s.midi.input || s.midi.output
  return (
    <header>
      <div className="navwrap">
        <div className="brand">
          <Mark />
          PocketPop
        </div>
        <nav aria-label="演奏模式">
          {modes.map(([key, title, Icon]) => (
            <button
              key={key}
              className={
                key === (s.panel === 'library' ? 'library' : s.practice ? 'practice' : 'play') ? 'chosen' : ''
              }
              onClick={() => {
                s.unlock()
                if (key === 'library') {
                  if (s.recording) s.notify('请先停止录音')
                  else s.showPanel(key)
                } else s.changeMode(key === 'practice')
              }}
            >
              <Icon />
              {title}
            </button>
          ))}
        </nav>
        <div className="tools">
          <button className={'connect ' + (connected ? 'active' : '')} onClick={() => s.showPanel('midi')}>
            <Midi />
            <span>
              MIDI<span className="desktop"> {connected ? '已连接' : '连接'}</span>
            </span>
            <i />
          </button>
          <span className="sep" />
          <button className="icon" title="使用帮助" onClick={() => s.showPanel('help')}>
            <CircleHelp />
          </button>
          <button
            className="icon fullscreen"
            title="全屏演奏"
            aria-description="按 Esc 或双击琴键之间的空白处退出"
            onClick={expand}
          >
            <Maximize />
          </button>
        </div>
      </div>
    </header>
  )
}
function Styles({ s }) {
  return (
    <div className="chooser">
      <div className="swatches">
        <Palette />
        <b>{themes[s.skin]}</b>
        {Object.entries(themes).map(([key, title]) => (
          <button
            key={key}
            title={title}
            aria-label={'切换皮肤 · ' + title}
            data-skin={key}
            aria-pressed={key === s.skin}
            onClick={() => s.setSkin(key)}
          >
            <span />
          </button>
        ))}
      </div>
      <div className="segments" aria-label="键帽标记">
        {[
          ['names', '音名'],
          ['numbers', '数字'],
          ['keys', '键位'],
        ].map(([key, title]) => (
          <button key={key} aria-pressed={key === s.labels} onClick={() => s.setLabels(key)}>
            {title}
          </button>
        ))}
      </div>
    </div>
  )
}
function Switch({ checked }) {
  return <i className={'toggle ' + (checked ? 'on' : '')} />
}
function Stepper({ value, min, max, set, label, delta = 1, display = value }) {
  return (
    <span className="stepper">
      <button
        className="icon"
        disabled={value <= min}
        onClick={() => set(clamp(value - delta, min, max))}
        aria-label={label + '降低'}
      >
        <Minus />
      </button>
      <b>{display}</b>
      <button
        className="icon"
        disabled={value >= max}
        onClick={() => set(clamp(value + delta, min, max))}
        aria-label={label + '升高'}
      >
        <Plus />
      </button>
    </span>
  )
}
function Mixer({ s }) {
  const show = (key) => () => s.showPanel(key)
  return (
    <div className="mixer">
      <button className="instrument" onClick={show('voice')} title="选择音色">
        <Piano />
        <span title={voices[s.voice].name}>
          {(voices[s.voice].base ? '和弦 · ' : '') +
            voices[s.voice].name
              .replace('MIKU「LA」歌声', 'MIKU LA')
              .replace('MIKU 联动限定钢琴', '限定钢琴')}
        </span>
        <ChevronDown className="caret" />
      </button>
      <span className="line" />
      <span className="octave">
        <button onClick={show('octave')} title="移调与八度">
          {s.transpose ? pitch(s.root) + ' 调' : '八度'}
        </button>
        <Stepper
          min={-1}
          max={2}
          set={s.setOctave}
          label="八度"
          value={s.octave}
          display={s.octave > 0 ? '+' + s.octave : s.octave}
        />
      </span>
      <span className="line l2" />
      <span className={'bpm ' + (s.metro ? 'enabled' : '')}>
        <button
          title={s.metro ? '停止节拍器' : '启动节拍器'}
          aria-pressed={s.metro}
          onClick={() => {
            s.unlock()
            s.setMetro(!s.metro)
          }}
        >
          <Metronome />
          {s.metro && <i key={s.beat} className="tick" />}
        </button>
        <button onClick={show('tempo')} title="设置节拍速度">
          <b>{s.bpm}</b>
          <span>BPM</span>
          <ChevronDown className="caret" />
        </button>
      </span>
      <span className="line l3" />
      <button className="sustain" aria-pressed={s.sustain} onClick={() => s.setSustain(!s.sustain)}>
        延音
        <Switch checked={s.sustain} />
      </button>
      <span className="line" />
      <button
        onClick={() => s.record()}
        className={'rec ' + (s.recording ? 'recording' : '')}
        title={s.recording ? '停止并保存录音' : '录制 MIDI'}
      >
        {s.recording ? (
          <>
            <Square fill="currentColor" />
            {clock(s.elapsed)}
          </>
        ) : (
          <>
            <i />
            录音
          </>
        )}
      </button>
    </div>
  )
}
function Names({ list, s }) {
  return list.map((i, j) => (
    <React.Fragment key={i}>
      {j > 0 ? ' + ' : null}
      {s.labels === 'numbers' ? (
        <span className="numeric">
          {digit(i)}
          {i >= 12 && <span className="octdots">{i === 24 ? '••' : '•'}</span>}
        </span>
      ) : (
        pretty(i, s.root, s.labels)
      )}
    </React.Fragment>
  ))
}
const noteKeys = (g, s) => [...new Set(g.notes.map((n) => fit(n.midi, s.root)))]
function Score({ s }) {
  const perPage = 48,
    count = Math.ceil(s.groups.length / perPage)
  const [page, setPage] = useState(Math.floor(Math.min(s.step, s.groups.length - 1) / perPage) + 1)
  const start = (page - 1) * perPage
  return (
    <div className="score-page">
      <div className="row score-meta">
        <b>{s.song.title}</b>
        <button className="soft" onClick={() => s.showPanel('library')}>
          <ListMusic />
          换一首
        </button>
      </div>
      <p>点任意一组音开始跟练。下方横线越长，按住的时间越久。</p>
      <div className="score-grid">
        {s.groups.slice(start, start + perPage).map((g, i) => (
          <button
            key={i}
            title={'第 ' + (start + i + 1) + ' 组音'}
            className={start + i === s.step ? 'hit' : start + i === s.step + 1 ? 'then' : ''}
            onClick={() => {
              s.seek(start + i)
              s.showPanel('')
            }}
          >
            <b>
              <Names list={noteKeys(g, s)} s={s} />
            </b>
            <i style={{ width: clamp(((g.notes[0].d * s.song.bpm) / 60) * 36, 7, 91) + '%' }} />
          </button>
        ))}
      </div>
      {count > 1 && (
        <div className="row pages">
          <Stepper
            min={1}
            max={count}
            value={page}
            set={setPage}
            label="页码"
            display={page + ' / ' + count}
          />
          <input
            type="range"
            min={1}
            max={count}
            value={page}
            aria-label="跳到页码"
            onChange={(e) => setPage(+e.target.value)}
          />
        </div>
      )}
    </div>
  )
}
function Lesson({ s }) {
  const done = s.step >= s.groups.length
  const challenge = s.report?.active
  const closing = s.cue && !s.landed && !s.playing
  const ringButton = (
    <button
      className="rhythm-toggle"
      aria-pressed={!!challenge}
      disabled={s.playing}
      title={challenge ? '退出节奏挑战，回到按对再走' : '节奏挑战 · 两个光圈依次收缩，合拢时按键，漏拍不停'}
      onClick={s.toggleChallenge}
    >
      <Target />
      {challenge ? '退出' : '节奏挑战'}
    </button>
  )
  const fmt = (i) => pretty(i, s.root, s.labels)
  const text = (arr) => arr.map(fmt).join(' + ')
  const upcoming = s.groups.slice(s.step + 2, s.step + 14)
  const progress = 100 * (s.step / Math.max(s.groups.length - 1, 1))
  return (
    <section className={challenge ? 'lesson rhythm-lesson' : 'lesson'}>
      <div className="scoretools">
        <button className="song" onClick={() => s.showPanel('score')} title="查看完整琴谱">
          <FileMusic />
          <b>{s.song.title}</b>
          <ChevronDown className="caret" />
        </button>
        <button className="part" onClick={() => s.showPanel('track')} title="练习音轨">
          <SlidersHorizontal />
          <span>{s.melody ? '单音' : '和弦'}</span>
        </button>
        <button className="icon" title="重新开始" onClick={() => s.seek(0)}>
          <RotateCcw />
        </button>
        <button className="icon" aria-pressed={s.loop} title="循环练习" onClick={() => s.setLoop(!s.loop)}>
          <Repeat2 />
        </button>
        <label className="select speed">
          <select
            aria-label="跟练和示范速度"
            title="调整跟练和示范的速度"
            value={s.speed}
            onChange={(e) => {
              s.setSpeed(+e.target.value)
              e.target.blur()
            }}
          >
            {[0.25, 0.5, 0.75, 1, 1.25, 1.5, 2].map((n) => (
              <option key={n} value={n}>
                {n}×
              </option>
            ))}
          </select>
          <ChevronDown className="caret" />
        </label>
        <button className="demo" onClick={() => s.demo()}>
          {s.playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
          {s.playing ? '暂停' : '示范'}
        </button>
      </div>
      <div className="progress">
        <input
          aria-label="琴谱位置"
          type="range"
          min={0}
          max={s.groups.length - 1}
          value={Math.min(s.step, s.groups.length - 1)}
          onChange={(e) => s.seek(+e.target.value)}
          style={{ '--pct': Math.min(100, progress) + '%' }}
        />
        <small>
          {Math.min(s.step + 1, s.groups.length)} / {s.groups.length}
        </small>
      </div>
      {done ? (
        <div className="finish">
          <Check />
          {s.report ? (
            <span className="rhythm-summary">
              命中 {s.report.hits}/{s.report.total} · 精准 {s.report.perfect} · 最高连击 {s.report.best}
            </span>
          ) : (
            '练习完成'
          )}
          <button onClick={() => (s.report ? s.beginChallenge(0) : s.seek(0))}>再练一次</button>
        </div>
      ) : (
        <div className="guide">
          <span className="cue hit" aria-live="polite">
            <i />
            {s.playing
              ? '正在弹'
              : challenge
                ? closing
                  ? '合圈按'
                  : '现在按'
                : s.miss !== null
                  ? '再试试'
                  : closing
                    ? '等合圈'
                    : '现在按'}
            <b>
              <Names list={s.now} s={s} />
            </b>
          </span>
          {!!s.next.length && (
            <span className="cue then">
              <i />
              {text(s.now) === text(s.next) ? '再按一次' : '下一音'}
              <b>
                <Names list={s.next} s={s} />
              </b>
            </span>
          )}
          {challenge && (
            <span
              className={'rhythm-stat ' + (s.feedback === '漏拍' || s.feedback === '太早' ? 'dropped' : '')}
            >
              {s.feedback || (s.report.total === 0 ? '准备' : s.report.streak + ' 连击')}
            </span>
          )}
          <div className="steps">
            {upcoming.map((g, i) => (
              <button key={i + s.step + 2} onClick={() => s.seek(s.step + i + 2)}>
                <span>
                  <Names list={noteKeys(g, s)} s={s} />
                </span>
              </button>
            ))}
          </div>
          {ringButton}
        </div>
      )}
    </section>
  )
}
function Modal({ s, title, children }) {
  const ref = useRef()
  useEffect(() => {
    const d = ref.current
    d.showModal()
    return () => {
      d.close()
    }
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={'panel ' + s.panel}
      onCancel={() => s.showPanel('')}
      onClick={(e) => {
        if (e.target === e.currentTarget) s.showPanel('')
      }}
    >
      <div className="panel-body">
        <div className="panel-h">
          <h2>{title}</h2>
          <button className="icon close" title="关闭" onClick={() => s.showPanel('')}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
const perPage = 40
function Library({ s, launch }) {
  const [incoming] = useState(() => launch.current)
  const [linked, setLinked] = useState(null)
  const [shared, setShared] = useState([])
  const [catalogState, catalogStatus] = useState('loading')
  const [publicOnly, setPublicOnly] = useState(!!incoming?.publicOnly)
  const [tab, setTab] = useState('anime'),
    [query, setQuery] = useState(''),
    [busy, wait] = useState(''),
    [error, warn] = useState(''),
    [removing, ask] = useState(''),
    [drag, highlight] = useState(false)
  const input = useRef(),
    alive = useRef(true),
    job = useRef(null),
    list = useRef(null),
    link = useRef(null),
    look = useRef(null)
  const [page, turn] = useState(1),
    [data, receive] = useState(null),
    [loading, spin] = useState(false),
    [rev, retry] = useState(0)
  const [providers, setProviders] = useState([])
  const [vocals, showVocals] = useState([]),
    [state, mark] = useState('')
  const online = tab === 'online',
    anime = tab === 'anime'
  useEffect(() => {
    alive.current = true
    launch.current = null
    if (incoming?.id) {
      wait('link')
      sharedItem(incoming.id)
        .then((item) => {
          if (alive.current) pick(item, incoming.game ? 'ready' : 'practice')
        })
        .catch((e) => {
          if (alive.current) {
            wait('')
            warn(e.message)
          }
        })
    }
    return () => {
      alive.current = false
      job.current?.abort()
      look.current?.abort()
    }
  }, [])
  useEffect(() => {
    const refresh = () => {
      turn(1)
      retry((v) => v + 1)
    }
    window.addEventListener('online', refresh)
    window.addEventListener('offline', refresh)
    return () => {
      window.removeEventListener('online', refresh)
      window.removeEventListener('offline', refresh)
    }
  }, [])
  useEffect(() => {
    if (!online) {
      spin(false)
      return
    }
    const ctrl = new AbortController()
    spin(true)
    const t = setTimeout(
      async () => {
        try {
          const res = await getResults(query, page, ctrl.signal)
          if (ctrl.signal.aborted) return
          if (page > 1 && res.items.length === 0) {
            turn(1)
            return
          }
          receive(res)
          list.current?.scrollTo(0, 0)
        } catch {
          if (!ctrl.signal.aborted) warn('搜索失败，请重新搜索')
        } finally {
          if (!ctrl.signal.aborted) spin(false)
        }
      },
      query ? 240 : 0,
    )
    return () => {
      clearTimeout(t)
      ctrl.abort()
    }
  }, [online, query, page, rev])
  useEffect(() => {
    if (!anime) return
    let active = true
    catalogStatus('loading')
    publicScores()
      .then((rows) => {
        if (!active) return
        setShared(rows.filter((p) => p.id.startsWith('shared-')))
        catalogStatus('ready')
      })
      .catch(() => {
        if (active) catalogStatus('offline')
      })
    return () => {
      active = false
    }
  }, [anime, rev])
  const catalog = useMemo(() => {
    if (!anime) return []
    const found = discover(s.saved, query, vocals, shared)
    return publicOnly ? found.filter((item) => validPublicId(item.id)) : found
  }, [anime, s.saved, query, vocals, shared, publicOnly])
  const pages = anime ? Math.max(1, Math.ceil(catalog.length / perPage)) : Math.ceil((data?.total || 0) / 20)
  const currentPage = Math.min(page, pages)
  const text = query.trim()
  const results = online
    ? loading
      ? []
      : data?.items || []
    : anime
      ? catalog.slice((currentPage - 1) * perPage, currentPage * perPage)
      : localResults(s.saved, query)
  const firstTitle = anime ? catalog.findIndex((row) => row.reference) : -1
  const available = firstTitle < 0 ? catalog.length : firstTitle
  function goPage(n) {
    if (!Number.isInteger(n)) return
    turn(clamp(n, 1, pages))
    setLinked(null)
    list.current?.scrollTo(0, 0)
    list.current?.closest('dialog')?.scrollTo(0, 0)
  }
  const crossLink = !anime && text && !results.length && !loading && titleMatch(text)
  const firstRef = results.findIndex((row) => row.reference)
  function change(q, next = tab) {
    setLinked(null)
    setQuery(q)
    turn(1)
    warn('')
    ask('')
    look.current?.abort()
    showVocals([])
    setProviders([])
    mark('')
    list.current?.scrollTo(0, 0)
    if (next === 'online' && (q !== query || tab !== next)) spin(true)
  }
  async function searchVocals() {
    if (!text || state === 'loading') return
    look.current?.abort()
    const ctrl = new AbortController()
    look.current = ctrl
    setPublicOnly(false)
    turn(1)
    mark('loading')
    let any = false
    const t = setTimeout(() => {
      if (!ctrl.signal.aborted) {
        ctrl.abort()
        if (!any) mark('failed')
      }
    }, 8500)
    try {
      await onlineTitles(text, ctrl.signal, (names, rows) => {
        if (ctrl.signal.aborted) return
        any = true
        setProviders(names)
        showVocals(rows)
        mark(rows.length ? 'done' : 'none')
      })
    } catch {
      if (!ctrl.signal.aborted) mark('failed')
    } finally {
      clearTimeout(t)
    }
  }
  function pickFolder() {
    if (busy) return
    const chooser = document.createElement('input')
    chooser.type = 'file'
    chooser.multiple = true
    if (!('webkitdirectory' in chooser)) {
      selectFile(null)
      return
    }
    chooser.webkitdirectory = true
    chooser.onchange = () => {
      const files = [...chooser.files].filter((f) => /\.midi?$/i.test(f.name))
      if (!files.length) {
        warn('这个文件夹中没有 .mid 或 .midi 文件。')
        return
      }
      read(files, null, true)
    }
    chooser.click()
  }
  function selectFile(item) {
    if (busy) return
    link.current = item
    input.current.multiple = !item
    input.current.click()
  }
  async function copyLink(item, game = true) {
    const link = shareLink(item.id, game)
    setLinked({ id: item.id, title: item.title, link, game, status: 'pending' })
    try {
      await navigator.clipboard.writeText(link)
      setLinked((old) => (old?.link === link ? { ...old, status: 'ok' } : old))
    } catch {
      setLinked((old) => (old?.link === link ? { ...old, status: 'manual' } : old))
    }
  }
  async function pick(item, mode = 'practice') {
    if (busy) return
    try {
      if (item.reference) {
        selectFile(item)
        return
      }
      // Capture mobile audio activation in the tap, before fetching the file.
      if (mode === 'game') s.unlock()
      wait(item.id)
      warn('')
      const old = s.saved.find((p) => p.id === item.id)
      if (old?.buffer) {
        s.load(old, true, mode)
        return
      }
      job.current = new AbortController()
      const { buffer, offline } = await fetchMidi(item, data?.source, job.current.signal)
      if (!alive.current) return
      s.load({ ...item, buffer }, false, mode)
      if (mode === 'practice')
        s.notify(offline ? '已从离线曲库导入，按橙色键开始' : '按橙色键开始，下一音等光圈合拢')
    } catch (e) {
      warn(e.message || '暂时无法导入')
    } finally {
      if (alive.current) wait('')
    }
  }
  async function read(files, selected, folder = false) {
    highlight(false)
    if (!files.length || busy) return
    if (files.length > 150 || files.reduce((sum, f) => sum + f.size, 0) > 64 * 1024 * 1024) {
      warn('一次最多导入 150 份 MIDI，总计 64 MB。请分批选择。')
      return
    }
    wait('file')
    warn('')
    const batch = folder || files.length > 1
    let ok = 0,
      reason = ''
    for (const file of files) {
      if (!alive.current) return
      try {
        if (file.size > 5242880) throw Error('请选择 5 MB 以内的 MIDI 文件')
        const info = fileInfo(file, await file.arrayBuffer(), batch ? null : selected)
        if (!alive.current) return
        if (batch) s.storeFile(info)
        else s.load(info)
        ok++
      } catch (e) {
        reason = e.message || '文件无法解析，请换一份 MIDI'
      }
    }
    if (!alive.current) return
    wait('')
    if (!batch && ok) s.notify('按橙色键开始，下一音等光圈合拢')
    else if (ok) {
      setTab('local')
      change(folder ? query : '', 'local')
      s.notify('已加入 ' + ok + ' 份琴谱，点选歌名开始跟练')
    }
    if (ok !== files.length) warn((batch ? files.length - ok + ' 个文件无法导入。' : '') + reason)
  }
  const source =
    data?.source === 'offline'
      ? '离线精选'
      : data?.source === 'backup'
        ? 'Mutopia · 备用目录'
        : data?.source === 'mirror'
          ? 'Mutopia · 镜像'
          : 'Mutopia · 在线'
  return (
    <div
      className="collection"
      onDragOver={(e) => {
        e.preventDefault()
        highlight(true)
      }}
      onDragLeave={() => highlight(false)}
      onDrop={(e) => {
        e.preventDefault()
        read([...e.dataTransfer.files])
      }}
    >
      <div className="librarybar">
        {[
          ['anime', '二次元'],
          ['online', '古典曲库'],
          ['local', '我的琴谱'],
        ].map(([k, v]) => (
          <button
            key={k}
            disabled={!!busy}
            aria-pressed={tab === k}
            onClick={() => {
              setTab(k)
              change('', k)
            }}
          >
            {v}
          </button>
        ))}
        <button className="primary import" disabled={!!busy} onClick={() => selectFile(null)}>
          <Upload />
          {busy === 'file' ? '导入中' : '导入 MIDI'}
        </button>
        <input
          type="file"
          accept=".mid,.midi,audio/midi,audio/x-midi"
          hidden
          ref={input}
          onChange={(e) => {
            read([...e.target.files], link.current)
            e.target.value = ''
          }}
        />
      </div>
      <label className={'search ' + (drag ? 'drag' : '')}>
        <Search />
        <input
          type="search"
          maxLength={96}
          disabled={!!busy}
          placeholder={
            drag
              ? '松开即可导入'
              : anime
                ? '搜索歌名、乐队或日文原名'
                : online
                  ? '搜索曲名、作曲家或作品号'
                  : '搜索已导入的琴谱和录音'
          }
          value={query}
          onChange={(e) => change(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
              e.target.blur()
              if (online) retry((v) => v + 1)
              if (anime) searchVocals()
            }
          }}
        />
      </label>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {anime && !publicOnly && (
        <div className="resultbar anisearch">
          {!text ? (
            <div className="tags">
              {['初音未来', '恋爱循环', '千本樱'].map((t) => (
                <button key={t} disabled={!!busy} onClick={() => change(t)}>
                  {t}
                </button>
              ))}
            </div>
          ) : (
            <button disabled={state === 'loading' || !!busy} onClick={searchVocals}>
              {state === 'loading' ? '正在查歌名…' : '在线查歌名'}
            </button>
          )}
          <a
            href={aigeiLink(query)}
            title={text ? '在爱给 MIDI 搜索「' + text + '」' : '打开爱给 MIDI 库'}
            target="_blank"
            rel="noreferrer"
          >
            {text ? '去爱给搜 MIDI' : '爱给 MIDI 库'}
            <ExternalLink />
          </a>
        </div>
      )}
      {online && (
        <div className="resultbar">
          <span role="status">{loading ? '正在搜索…' : source + ' · ' + (data?.total || 0) + ' 首'}</span>
          {data?.source === 'offline' ? (
            <button onClick={() => retry((v) => v + 1)}>重新连接</button>
          ) : !query ? (
            <div className="tags">
              {['肖邦', '巴赫', '枫叶拉格'].map((t) => (
                <button key={t} disabled={!!busy} onClick={() => change(t)}>
                  {t}
                </button>
              ))}
            </div>
          ) : (
            <button disabled={!!busy} onClick={() => change('')}>
              显示全部
            </button>
          )}
        </div>
      )}
      {anime && (
        <div className="share-filter">
          <button
            aria-pressed={!publicOnly}
            onClick={() => {
              setPublicOnly(false)
              turn(1)
              list.current?.scrollTo(0, 0)
            }}
          >
            全部
          </button>
          <button
            aria-pressed={publicOnly}
            onClick={() => {
              setPublicOnly(true)
              turn(1)
              list.current?.scrollTo(0, 0)
            }}
          >
            只看共享谱
          </button>
          {catalogState === 'offline' ? (
            <button onClick={() => retry((v) => v + 1)}>重连曲库</button>
          ) : (
            <span role="status">
              {catalogState === 'loading'
                ? '加载共享谱…'
                : '可玩 ' + available.toLocaleString('zh-CN') + ' 首'}
            </span>
          )}
        </div>
      )}
      {linked && (
        <div className="copy-panel" role="status">
          {linked.status === 'manual' ? (
            <input
              readOnly
              aria-label={linked.game ? '音游链接' : '跟练链接'}
              value={linked.link}
              onFocus={(e) => e.target.select()}
              onClick={(e) => e.target.select()}
            />
          ) : (
            <span>
              {linked.status === 'ok' ? (linked.game ? '音游链接已复制' : '跟练链接已复制') : '正在复制'} ·{' '}
              {linked.title}
            </span>
          )}
          <button className="switch-share" onClick={() => copyLink(linked, !linked.game)}>
            {linked.game ? '复制跟练链接' : '复制音游链接'}
          </button>
          <button onClick={() => setLinked(null)} aria-label="关闭分享提示">
            <X />
          </button>
        </div>
      )}
      {crossLink && (
        <button
          className="cross-song"
          onClick={() => {
            setTab('anime')
            change(query, 'anime')
          }}
        >
          <Music2 /> 在二次元曲库查看《{crossLink.title}》
        </button>
      )}
      <div className="listing" ref={list} aria-busy={loading && online}>
        {anime && !publicOnly && state && (
          <p className="voca-note" role="status">
            {state === 'failed' ? (
              '在线歌名查询暂时不可用，仍可按本地索引匹配。'
            ) : state === 'loading' ? (
              '正在查询曲目信息…'
            ) : state === 'none' ? (
              '没有更多线上结果，试试日文原名。'
            ) : (
              <>
                仅查询曲名和作者 ·{' '}
                {providers.map((src, i) => (
                  <React.Fragment key={src}>
                    {i > 0 ? ' / ' : ''}
                    {src === 'VocaDB' ? (
                      <a href="https://wiki.vocadb.net/docs/license" target="_blank" rel="noreferrer">
                        VocaDB
                      </a>
                    ) : (
                      src
                    )}
                  </React.Fragment>
                ))}
              </>
            )}
          </p>
        )}
        {anime && !publicOnly && results.length > 0 && firstRef !== 0 && currentPage === 1 && pages === 1 && (
          <div className="list-label">
            可直接玩{' '}
            <span>
              {firstRef < 0 ? results.length : firstRef} 首
              {results.some((row) => row.level) ? ' · 含 PocketPop 原创' : ''}
            </span>
          </div>
        )}
        {results.map((item, i) => (
          <React.Fragment key={item.id}>
            {anime && firstRef === i && (
              <div className="list-label">
                暂无共享谱 <span>可选取你自己的 MIDI 跟练</span>
              </div>
            )}
            <div className={'piece' + (item.reference ? ' reference' : '')}>
              <button
                className="pieceinfo"
                disabled={!!busy}
                onClick={() => pick(item, validPublicId(item.id) ? 'game' : 'practice')}
              >
                <span className="tile">{item.reference ? <FileMusic /> : <Music2 />}</span>
                <span>
                  <b title={item.title}>{item.title}</b>
                  <small>
                    {[
                      item.jp && item.jp !== item.title ? item.jp : '',
                      item.level ? item.composer.replace('PocketPop 原创 · ', '') : item.composer,
                      item.opus,
                      item.level,
                      item.duration ? clock(item.duration) : '',
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </small>
                </span>
              </button>
              {tab === 'local' ? (
                removing === item.id ? (
                  <>
                    <button
                      className="danger"
                      onClick={() => {
                        ask('')
                        s.remove(item.id)
                      }}
                    >
                      确认删除
                    </button>
                    <button className="icon" title="取消" onClick={() => ask('')}>
                      <X />
                    </button>
                  </>
                ) : (
                  <>
                    <button className="icon" title="下载 MIDI" onClick={() => saveFile(item)}>
                      <Download />
                    </button>
                    <button className="icon" title="删除曲谱" onClick={() => ask(item.id)}>
                      <Trash2 />
                    </button>
                  </>
                )
              ) : (
                item.sourceUrl && (
                  <a
                    className="icon"
                    href={item.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    title={
                      item.reference ? '查看曲目信息' : '查看原谱 · ' + item.edition + ' · ' + item.typesetter
                    }
                  >
                    <ExternalLink />
                  </a>
                )
              )}
              {anime && validPublicId(item.id) && (
                <a
                  className="icon download-shared"
                  href={midiLink(item.id)}
                  download={item.title + '.mid'}
                  title="下载 MIDI"
                  aria-label={'下载《' + item.title + '》的 MIDI'}
                >
                  <Download />
                </a>
              )}
              {removing !== item.id && validPublicId(item.id) && (
                <button
                  className="icon share-score"
                  disabled={!!busy}
                  title="复制音游链接"
                  aria-label={'复制《' + item.title + '》的音游链接'}
                  onClick={() => copyLink(item)}
                >
                  {linked?.id === item.id && linked.status === 'ok' ? <Check /> : <Link2 />}
                </button>
              )}
              {removing !== item.id && (
                <button disabled={!!busy} className="pick" onClick={() => pick(item)}>
                  {busy === item.id ? (
                    <LoaderCircle className="spin" />
                  ) : item.reference ? (
                    '选取 MIDI'
                  ) : tab === 'local' || validPublicId(item.id) ? (
                    '跟练'
                  ) : s.saved.some((p) => p.id === item.id) ? (
                    '继续练习'
                  ) : (
                    '导入跟练'
                  )}
                </button>
              )}
              {removing !== item.id && !item.reference && (
                <button
                  disabled={!!busy}
                  className="play-challenge"
                  aria-label={'玩《' + item.title + '》音游'}
                  onClick={() => pick(item, 'game')}
                >
                  <Play fill="currentColor" />
                  音游
                </button>
              )}
            </div>
          </React.Fragment>
        ))}
        {(online && loading) || (anime && catalogState === 'loading' && !results.length) ? (
          <div className="blank">
            <LoaderCircle className="spin" />
            {anime ? '正在读取共享谱…' : '正在检索公版 MIDI'}
          </div>
        ) : (
          !results.length && (
            <div className="blank">
              <FileMusic />
              {online
                ? '没有找到可导入的公版曲目'
                : anime
                  ? publicOnly
                    ? '这首歌还没有共享 MIDI'
                    : '没有匹配的本地琴谱或歌名'
                  : query
                    ? '没有找到匹配的琴谱'
                    : '导入 MIDI 或录一段演奏，就能在这里找到它。'}
              {(online || anime) && (
                <>
                  <small>
                    {anime
                      ? publicOnly
                        ? '可切回「全部」查看歌名并匹配本机文件。'
                        : '可以在上方查找曲名，或直接导入自己的 MIDI。'
                      : '可以试试原文曲名或作品号，也可以导入自己的 MIDI 文件。'}
                  </small>
                  <button className="pick" onClick={() => selectFile(null)}>
                    导入本地 MIDI
                  </button>
                </>
              )}
            </div>
          )
        )}
      </div>
      {anime && pages > 1 && (
        <div className="pager shared-pager" aria-label="曲库翻页">
          <button disabled={!!busy || currentPage === 1} onClick={() => goPage(currentPage - 1)}>
            上一页
          </button>
          <label>
            <input
              type="number"
              min={1}
              max={pages}
              step={1}
              key={currentPage}
              defaultValue={currentPage}
              inputMode="numeric"
              aria-label="曲库页码"
              onFocus={(e) => e.target.select()}
              onBlur={(e) => {
                if (e.target.value) goPage(Math.round(+e.target.value))
                e.target.value = String(currentPage)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.target.blur()
              }}
            />
            / {pages}
          </label>
          <button disabled={!!busy || currentPage === pages} onClick={() => goPage(currentPage + 1)}>
            下一页
          </button>
        </div>
      )}
      <div className="caption">
        {online && pages > 1 ? (
          <span className="pager">
            <button disabled={!!busy || page === 1 || loading} onClick={() => turn(page - 1)}>
              上一页
            </button>
            <b>
              {page} / {pages}
            </b>
            <button disabled={!!busy || page === pages || loading} onClick={() => turn(page + 1)}>
              下一页
            </button>
          </span>
        ) : online ? (
          '一键导入公版 MIDI 到「我的琴谱」'
        ) : anime ? (
          <button
            className="folder-pick"
            title="批量导入文件夹中的 MIDI，文件仅保存在本机"
            onClick={pickFolder}
            disabled={!!busy}
          >
            <FolderOpen />
            导入 MIDI 文件夹
          </button>
        ) : (
          '琴谱保存在当前浏览器中，建议下载备份。'
        )}
        <button onClick={() => s.loadSong(drill())} disabled={!!busy}>
          练习音阶
        </button>
      </div>
    </div>
  )
}
function MidiSettings({ s }) {
  const m = s.midi
  return (
    <div className="stack">
      <p>连接电子琴后，用实体琴键演奏和跟练。选择输出设备，还能用网页琴键控制外部音源。</p>
      {!m.supported ? (
        <div className="notice">
          当前环境无法使用 Web MIDI。请使用支持 Web MIDI 的浏览器通过 HTTPS 打开。你仍可在曲库导入 MIDI 文件。
        </div>
      ) : !m.access ? (
        <>
          <button className="primary" onClick={m.connect}>
            <Usb />
            连接 MIDI 设备
          </button>
          {m.status && <p>{m.status}</p>}
        </>
      ) : (
        <>
          {!m.inputs.length && !m.outputs.length && (
            <div className="notice">还没有检测到设备。请确认数据线已接好，设备已开启 MIDI 模式。</div>
          )}
          {['input', 'output'].map((k) => (
            <label className="row" key={k}>
              {k === 'input' ? '输入设备' : '输出设备'}
              <span className="select">
                <select
                  value={m[k]}
                  onChange={(e) => {
                    s.stop()
                    ;(k === 'input' ? m.setInput : m.setOutput)(e.target.value)
                  }}
                >
                  <option value="">关闭</option>
                  {m[k + 's'].map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name || p.id}
                    </option>
                  ))}
                </select>
                <ChevronDown className="caret" />
              </span>
            </label>
          ))}
          <button className="soft" onClick={m.disconnect}>
            <Power />
            断开连接
          </button>
        </>
      )}
      <button className="soft" onClick={() => (s.recording ? s.showPanel('') : s.showPanel('library'))}>
        <FileMusic />
        {s.recording ? '返回录音' : '打开 MIDI 曲库'}
      </button>
    </div>
  )
}
const titles = {
  score: '完整琴谱',
  midi: 'MIDI 连接',
  help: '演奏指南',
  voice: '选择音色',
  volume: '音量',
  octave: '音高设置',
  tempo: '节拍器',
  library: 'MIDI 曲库',
  challenge: '节奏挑战',
  track: '练习设置',
  record: '录音已保存',
}
function Panel({ s, launch }) {
  const close = () => s.showPanel('')
  const p = s.panel
  if (!p) return null
  return (
    <Modal s={s} title={titles[p]}>
      {p === 'challenge' ? (
        <div className="game-invite">
          <div className="game-target" aria-hidden="true">
            <Target />
          </div>
          <h3>{s.song.title}</h3>
          <div className="details">
            {s.song.bpm} BPM · {clock(s.song.duration)} · {s.groups.length} 组音
          </div>
          <p>光圈缩到键边时按下。漏拍也没关系，跟上下一个光圈就好。</p>
          <div className="row">
            速度
            <div className="segments">
              {[0.5, 0.75, 1, 1.25].map((rate) => (
                <button key={rate} aria-pressed={s.speed === rate} onClick={() => s.setSpeed(rate)}>
                  {rate}×
                </button>
              ))}
            </div>
          </div>
          <button
            className="primary challenge-start"
            onClick={() => {
              s.showPanel('')
              s.beginChallenge(0)
            }}
          >
            <Play fill="currentColor" />
            开始挑战
          </button>
          <button className="practice-instead" onClick={() => s.changeMode(true)}>
            先慢慢跟练
          </button>
        </div>
      ) : p === 'score' ? (
        <Score s={s} />
      ) : p === 'midi' ? (
        <MidiSettings s={s} />
      ) : p === 'library' ? (
        <Library s={s} launch={launch} />
      ) : p === 'voice' ? (
        <VoicePicker s={s} close={close} launch={launch} />
      ) : p === 'help' ? (
        <div className="stack helptext">
          <div>
            <b>
              <Keyboard />
              弹奏
            </b>
            <p>
              点按、滑奏或多指同时按键。电脑用 QWERT、ASDFG、ZXCVB 三排字母键，按住空格延音。独立数字小键盘的
              1–7 也能弹，按住 Shift 升高一个八度。半音用数字行的 1、2、4、5、6、7、8、9、0
              和减号，切到「键位」即可查看。点右上角的全屏图标可单独显示整台琴。拖动旋钮调音量或音色，双击空白处或按
              Esc 退出全屏。
            </p>
          </div>
          <div>
            <b>
              <SlidersHorizontal />
              调音
            </b>
            <p>
              上下拖动或点按旋钮，左侧调音量，右侧换音色。点「八度」可以移调。数字键帽用上方的点表示高八度。
            </p>
          </div>
          <div>
            <b>
              <Music2 />
              音色与音源
            </b>
            <p>
              点音色名称或右旋钮，打开「实录」试听钢琴、二胡、小提琴和人声。联名款音色均为仿真。MIKU LA 为合成音，三味线取自 FluidR3 GM。
            </p>
            <p>
              钢琴使用 Alexander Holm 的{' '}
              <a href="https://github.com/sfzinstruments/SalamanderGrandPiano" target="_blank" rel="noreferrer">Salamander Grand Piano V3</a>{' '}
              （<a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noreferrer">CC BY 3.0</a>）。
              管弦乐等采自 Versilian Studios 的 VSCO 2 CE 与 VCSL，二胡采自 Karoryfer Samples，均为 CC0。
              部分单音来自 Frank Wen 的{' '}
              <a href="https://github.com/gleitz/midi-js-soundfonts" target="_blank" rel="noreferrer">FluidR3 GM</a>{' '}
              （MIDI.js Soundfonts 渲染，<a href="https://creativecommons.org/licenses/by/3.0/us/" target="_blank" rel="noreferrer">CC BY 3.0 US</a>）。单音经剪裁、调音、循环或转码。
            </p>
            <p>
              Vocal: Chiaki · 千亞紀 CHiAKi UTAU CV v1.2。
              <a href="https://chiaki.ch/character/chiaki#terms" target="_blank" rel="noreferrer">声库使用规约</a>
            </p>
          </div>
          <div>
            <b>
              <BookOpen />
              跟练
            </b>
            <p>
              第一音随时按。之后看橙色光环，缩到键边时按下，紫色虚线预告下一音。普通跟练会等你按对，和弦可分次按。点「节奏挑战」后，乐曲自动播放。两个同色光圈先后缩到键边，哪个圈先合拢就按哪个键。同一键出现两圈就连按两次，漏拍也会继续。按键只计分，乐曲按原节奏发声。倍速对跟练和示范都生效。点曲名可展开完整琴谱，拖动进度条或点后面的音可以跳转。超出琴键范围的音会移到可弹的八度，示范保留原音高。
            </p>
          </div>
          <div>
            <b>
              <Music />
              曲谱与录音
            </b>
            <p>
              点共享谱歌名或「音游」直接开始，点「跟练」可以按对再走。紫色按钮让你选择自己的
              MIDI。输歌名后，点「去爱给搜 MIDI」打开爱给的搜索页。按回车或点「在线查歌名」仅从 iTunes 或
              VocaDB 查询曲目信息。可从文件夹批量导入自己的
              MIDI，文件只保存在当前浏览器。选「只看共享谱」可下载服务器里的
              MIDI，点链接图标可复制音游链接，也可以切换成跟练链接。每个文件最大 5
              MB，可多选。录音仅记录琴键，停止后可在「我的琴谱」下载。
            </p>
          </div>
        </div>
      ) : p === 'volume' ? (
        <div className="stack">
          <div className="row">
            {s.volume ? <Volume2 /> : <VolumeX />}
            <input
              type="range"
              min="0"
              max="100"
              aria-label="音量"
              value={s.volume}
              onChange={(e) => s.setVolume(+e.target.value)}
            />
            <b>{s.volume}%</b>
          </div>
          <button className="primary" onClick={close}>
            完成
          </button>
        </div>
      ) : p === 'octave' ? (
        <div className="stack">
          <div className="row">
            八度
            <Stepper min={-1} max={2} label="八度" set={s.setOctave} value={s.octave} />
          </div>
          <div className="row">
            移调（半音）
            <Stepper min={-6} max={6} label="移调" set={s.setTranspose} value={s.transpose} />
          </div>
          <div className="row">
            当前音域
            <b>
              {name(s.root)} – {name(s.root + 24)}
            </b>
          </div>
          <div className="actions">
            <button
              className="soft"
              onClick={() => {
                s.setOctave(0)
                s.setTranspose(0)
              }}
            >
              重置
            </button>
            <button className="primary" onClick={close}>
              完成
            </button>
          </div>
        </div>
      ) : p === 'tempo' ? (
        <div className="stack">
          <div className="row">
            速度（BPM）
            <Stepper min={30} max={240} label="速度" set={s.setBpm} value={s.bpm} />
          </div>
          <input
            type="range"
            min={30}
            max={240}
            value={s.bpm}
            aria-label="节拍速度"
            onChange={(e) => s.setBpm(+e.target.value)}
          />
          <div className="row">
            每小节拍数
            <div className="segments">
              {[2, 3, 4, 6].map((n) => (
                <button key={n} aria-pressed={s.meter === n} onClick={() => s.setMeter(n)}>
                  {n}
                </button>
              ))}
            </div>
          </div>
          <div className="actions">
            <button
              className="soft"
              onClick={() => {
                s.unlock()
                s.setMetro(!s.metro)
              }}
            >
              {s.metro ? '停止' : '启动'}节拍器
            </button>
            <button className="primary" onClick={close}>
              完成
            </button>
          </div>
        </div>
      ) : p === 'track' ? (
        <div className="stack">
          <label className="row">
            音轨
            <span className="select">
              <select value={s.track} onChange={(e) => s.changePart(+e.target.value, s.melody)}>
                <option value="-1">全部音轨</option>
                {s.song.tracks.map((t, i) => (
                  <option key={i} value={i}>
                    {s.song.id?.startsWith('mutopia') &&
                    s.song.tracks.length === 2 &&
                    (!s.song.instrument || /^piano$/i.test(s.song.instrument))
                      ? i
                        ? '左手'
                        : '右手'
                      : i + 1 + ' · ' + t.title}
                  </option>
                ))}
              </select>
              <ChevronDown className="caret" />
            </span>
          </label>
          <div className="row">
            弹奏方式
            <div className="segments">
              {['单音', '和弦'].map((v, i) => (
                <button key={v} aria-pressed={s.melody === !i} onClick={() => s.changePart(s.track, !i)}>
                  {v}
                </button>
              ))}
            </div>
          </div>
          <p>
            {s.melody ? '单音模式取每组音中最高的一个音。' : '同一组音可以一起弹，也可以依次弹。'}
            超出音域时自动移动八度，示范按原音高演奏。切换设置会回到开头。
          </p>
          <button className="primary" onClick={close}>
            开始练习
          </button>
        </div>
      ) : p === 'record' && s.saved[0] ? (
        <div className="stack">
          <p>
            {s.saved[0].title} · {clock(s.saved[0].duration)}
            <br />
            可在 MIDI 曲库的「我的琴谱」中再次打开。
          </p>
          <button
            className="primary"
            onClick={() => s.loadSong({ ...s.saved[0], ...parse(s.saved[0].buffer) }, true)}
          >
            <Play />
            播放录音
          </button>
          <div className="actions">
            <button className="soft" onClick={() => saveFile(s.saved[0])}>
              <Download />
              下载 MIDI
            </button>
            <button className="soft" onClick={() => s.load(s.saved[0], true)}>
              <BookOpen />
              跟练
            </button>
          </div>
        </div>
      ) : null}
    </Modal>
  )
}
function App() {
  const s = useStudio()
  const { instrumentOnly, enter } = useKeyboardScreen()
  const launch = useRef(null)
  useEffect(() => {
    const params = new URLSearchParams(location.search)
    const game = params.has('play')
    if (game || params.has('score') || ['public', 'anime'].includes(params.get('library'))) {
      launch.current = {
        id: params.get(game ? 'play' : 'score'),
        game,
        publicOnly: params.get('library') === 'public',
      }
      s.showPanel('library')
    } else if (['live', 'shamisen'].includes(params.get('voices'))) {
      launch.current = { voices: params.get('voices') }
      s.showPanel('voice')
    }
  }, [])
  return (
    <div
      className={'stage ' + (s.practice ? 'practice' : 'free') + (instrumentOnly ? ' instrument-only' : '')}
      data-skin={s.skin}
    >
      <Header s={s} expand={enter} />
      <main>
        <div className="desk">
          {s.practice && <Lesson s={s} />}
          <Styles s={s} />
          <Device {...s} instrumentOnly={instrumentOnly} />
          <Mixer s={s} />
        </div>
      </main>
      {s.message && (
        <div className="toast" role="status">
          {s.message}
        </div>
      )}
      <Panel s={s} launch={launch} key={s.panel} />
    </div>
  )
}
createRoot(document.getElementById('root')).render(<App />)
