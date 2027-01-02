import { useEffect, useMemo, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  ArrowDownToLine, ArrowLeftRight, Check, CheckCheck, ChevronDown, Circle, Clock3,
  Flame, ListTodo, Monitor, Moon, Pencil, Plus, Sparkles, Sun, Trash2, Upload, X,
} from 'lucide-react'
import { db, seedTasks } from './db'
import TaskModal from './components/TaskModal'
import { downloadBackup, readBackup } from './utils/backup'
import { getCurrentTimeOfDay, pickNextTask } from './utils/matcher'
import type { MoodLevel, Task, TaskInput, TimeOfDay } from './types'

type Tab = 'suggest' | 'tasks'
type Filter = 'all' | 'routine' | 'once' | 'done'
type ThemePreference = 'auto' | 'light' | 'dark'
const noTasks: Task[] = []

function getSavedTheme(): ThemePreference {
  try {
    const saved = localStorage.getItem('dosomething-theme')
    return saved === 'light' || saved === 'dark' ? saved : 'auto'
  } catch {
    return 'auto'
  }
}

const moods: { value: MoodLevel; label: string; emoji: string; help: string }[] = [
  { value: 'lazy', label: 'Lười một chút', emoji: '😴', help: 'Việc nhẹ thôi' },
  { value: 'normal', label: 'Bình thường', emoji: '😌', help: 'Vừa sức là được' },
  { value: 'focus', label: 'Đang tập trung', emoji: '🔥', help: 'Có thể làm việc khó' },
]

const timeLabels: Record<TimeOfDay, string> = {
  morning: 'Sáng', afternoon: 'Chiều', evening: 'Tối', any: 'Bất kỳ',
}
const moodLabels: Record<MoodLevel, string> = {
  lazy: 'Nhẹ nhàng', normal: 'Bình thường', focus: 'Tập trung',
}

function App() {
  const tasks = useLiveQuery(() => db.tasks.toArray())
  const [tab, setTab] = useState<Tab>('suggest')
  const [mood, setMood] = useState<MoodLevel>('normal')
  const [themePreference, setThemePreference] = useState<ThemePreference>(getSavedTheme)
  const [themeMenuOpen, setThemeMenuOpen] = useState(false)
  const [systemTime, setSystemTime] = useState(() => new Date())
  const [excludedIds, setExcludedIds] = useState<number[]>([])
  const [suggestedId, setSuggestedId] = useState<number>()
  const [editingTask, setEditingTask] = useState<Task | undefined>()
  const [modalOpen, setModalOpen] = useState(false)
  const [filter, setFilter] = useState<Filter>('all')
  const [toast, setToast] = useState('')
  const [error, setError] = useState('')
  const importRef = useRef<HTMLInputElement>(null)
  const themePickerRef = useRef<HTMLDivElement>(null)
  const themeTriggerRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const timer = window.setInterval(() => setSystemTime(new Date()), 30_000)
    const refreshOnFocus = () => setSystemTime(new Date())
    window.addEventListener('focus', refreshOnFocus)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', refreshOnFocus)
    }
  }, [])

  useEffect(() => {
    if (!themeMenuOpen) return

    function handlePointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !themePickerRef.current?.contains(event.target)) {
        setThemeMenuOpen(false)
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setThemeMenuOpen(false)
        themeTriggerRef.current?.focus()
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [themeMenuOpen])

  function chooseTheme(preference: ThemePreference) {
    setThemePreference(preference)
    setThemeMenuOpen(false)
    try {
      localStorage.setItem('dosomething-theme', preference)
    } catch {
      notify('Không thể lưu giao diện trên thiết bị này. Lựa chọn chỉ áp dụng đến khi tải lại trang.', true)
    }
  }

  const time = getCurrentTimeOfDay(systemTime)
  const hour = systemTime.getHours()
  const theme = themePreference === 'auto'
    ? hour >= 7 && hour < 21 ? 'light' : 'dark'
    : themePreference
  const greeting = hour < 5
    ? 'Khuya rồi, nhớ nghỉ ngơi nhé'
    : `Chào buổi ${time === 'morning' ? 'sáng' : time === 'afternoon' ? 'chiều' : 'tối'}`
  const clock = new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(systemTime)

  const taskList = tasks ?? noTasks
  const suggested = taskList.find((task) => task.id === suggestedId)
  const filteredTasks = useMemo(() => taskList.filter((task) => {
    if (filter === 'routine') return task.isRoutine
    if (filter === 'once') return !task.isRoutine
    if (filter === 'done') return task.done || task.lastDoneAt !== undefined
    return true
  }), [filter, taskList])
  const completedCount = taskList.filter((task) => task.done || task.lastDoneAt !== undefined).length

  function notify(message: string, isError = false) {
    setToast(isError ? '' : message)
    setError(isError ? message : '')
    window.setTimeout(() => {
      setToast('')
      setError('')
    }, 3500)
  }

  function updateMood(nextMood: MoodLevel) {
    setMood(nextMood)
    setExcludedIds([])
    setSuggestedId(undefined)
  }

  function suggestNext(idsToExclude = excludedIds) {
    if (!tasks) return
    const task = pickNextTask(taskList, mood, time, idsToExclude, systemTime.getTime())
    if (!task) {
      setSuggestedId(undefined)
      notify('Hiện chưa có việc phù hợp. Nghỉ một chút hoặc thêm việc mới nhé!', true)
      return
    }
    setSuggestedId(task.id)
    setToast('')
    setError('')
  }

  async function saveTask(input: TaskInput) {
    const { id, createdAt, lastDoneAt, done, ...fields } = input
    const values = {
      ...fields,
      createdAt: createdAt ?? Date.now(),
      done: done ?? false,
      ...(lastDoneAt === undefined ? {} : { lastDoneAt }),
    }
    if (id === undefined) await db.tasks.add(values)
    else await db.tasks.update(id, values)
    setSuggestedId(undefined)
    setExcludedIds([])
    notify(id === undefined ? 'Đã thêm việc mới.' : 'Đã lưu thay đổi.')
  }

  async function completeTask(task: Task) {
    if (task.id === undefined) return
    try {
      await db.tasks.update(task.id, task.isRoutine
        ? { lastDoneAt: Date.now() }
        : { done: true })
      setSuggestedId(undefined)
      setExcludedIds([])
      notify('Tốt lắm. Từng việc nhỏ cũng là tiến lên 🌱')
    } catch {
      notify('Không thể cập nhật việc này. Hãy thử lại.', true)
    }
  }

  async function toggleTask(task: Task) {
    if (task.id === undefined) return
    try {
      if (task.isRoutine) {
        await db.tasks.update(task.id, task.lastDoneAt === undefined
          ? { lastDoneAt: Date.now() }
          : { lastDoneAt: undefined })
      } else {
        await db.tasks.update(task.id, { done: !task.done })
      }
    } catch {
      notify('Không thể cập nhật việc này. Hãy thử lại.', true)
    }
  }

  async function removeTask(task: Task) {
    if (task.id === undefined || !window.confirm(`Xoá "${task.title}" khỏi danh sách?`)) return
    try {
      await db.tasks.delete(task.id)
      if (suggestedId === task.id) setSuggestedId(undefined)
      notify('Đã xoá việc.')
    } catch {
      notify('Không thể xoá việc này. Hãy thử lại.', true)
    }
  }

  async function loadSampleTasks() {
    if (taskList.length > 0) return
    try {
      await db.tasks.bulkAdd(seedTasks.map((task) => ({ ...task, createdAt: Date.now() })))
      notify('Đã thêm 10 việc mẫu. Bạn có thể sửa hoặc xoá bất cứ lúc nào.')
    } catch {
      notify('Không thể nạp việc mẫu. Hãy thử lại.', true)
    }
  }

  async function importFile(file?: File) {
    if (!file) return
    try {
      const imported = await readBackup(file)
      await db.tasks.bulkAdd(imported)
      setSuggestedId(undefined)
      setExcludedIds([])
      notify(`Đã nhập ${imported.length} việc vào danh sách.`)
    } catch (importError) {
      notify(importError instanceof Error ? importError.message : 'Không thể nhập tệp này.', true)
    } finally {
      if (importRef.current) importRef.current.value = ''
    }
  }

  return (
    <div className="app-shell" data-theme={theme}>
      <header className="topbar">
        <div className="brand-group">
          <a className="brand" href="#" onClick={(event) => { event.preventDefault(); setTab('suggest') }}>
            <span className="brand-mark"><Check size={19} strokeWidth={3} /></span>
            <span>DoSomething</span>
          </a>
          <span className="brand-tagline">Chọn một việc phù hợp, bắt đầu ngay.</span>
        </div>
        <nav className="main-nav" aria-label="Điều hướng chính">
          <button className={`nav-item ${tab === 'suggest' ? 'active' : ''}`} onClick={() => setTab('suggest')}><Sparkles size={16} /> Gợi ý</button>
          <button className={`nav-item ${tab === 'tasks' ? 'active' : ''}`} onClick={() => setTab('tasks')}><ListTodo size={16} /> Danh sách <span className="nav-count">{taskList.length}</span></button>
        </nav>
        <div className="theme-picker" ref={themePickerRef}>
          <button
            ref={themeTriggerRef}
            className="theme-trigger"
            type="button"
            aria-label={`Giao diện: ${themePreference === 'auto' ? 'Tự động' : themePreference === 'light' ? 'Sáng' : 'Tối'}`}
            aria-haspopup="true"
            aria-expanded={themeMenuOpen}
            aria-controls="theme-options"
            onClick={() => setThemeMenuOpen((open) => !open)}
          >
            {themePreference === 'auto' ? <Monitor size={16} /> : themePreference === 'light' ? <Sun size={16} /> : <Moon size={16} />}
            <span>{themePreference === 'auto' ? 'Tự động' : themePreference === 'light' ? 'Sáng' : 'Tối'}</span>
            <ChevronDown size={14} className="theme-chevron" aria-hidden="true" />
          </button>
          {themeMenuOpen && (
            <fieldset className="theme-options" id="theme-options" aria-label="Chọn giao diện">
              {([
                ['auto', 'Tự động', <Monitor size={16} key="auto" />],
                ['light', 'Sáng', <Sun size={16} key="light" />],
                ['dark', 'Tối', <Moon size={16} key="dark" />],
              ] as const).map(([value, label, icon]) => (
                <label className={`theme-option ${themePreference === value ? 'selected' : ''}`} key={value}>
                  <input
                    type="radio"
                    name="theme-preference"
                    value={value}
                    checked={themePreference === value}
                    onChange={() => chooseTheme(value)}
                  />
                  <span className="theme-option-icon">{icon}</span>
                  <span className="theme-option-copy">
                    <strong>{label}</strong>
                    {value === 'auto' && <small>Theo giờ hệ thống</small>}
                  </span>
                  {themePreference === value && <Check size={16} className="theme-option-check" />}
                </label>
              ))}
            </fieldset>
          )}
        </div>
        <div className="topbar-note"><span className="online-dot" /> Riêng tư · lưu trên thiết bị</div>
      </header>

      <main className="main-content">
        {!tasks ? (
          <div className="loading-state"><span className="spinner" /> Đang mở danh sách của bạn…</div>
        ) : tab === 'suggest' ? (
          <section className="suggest-layout">
            <div className="context-panel">
              <div className="context-time">
                <span className="context-icon"><Clock3 size={17} /></span>
                <div className="context-copy">
                  <span className="context-label">{greeting}</span>
                  <span className="context-value">{clock} <span>· Buổi {timeLabels[time].toLowerCase()}</span></span>
                </div>
                <span className="system-time-badge"><Monitor size={14} /> Giờ hệ thống</span>
              </div>
              <div className="context-divider" />
              <div className="mood-section">
                <span className="mood-heading">Bạn đang cảm thấy thế nào?</span>
                <div className="mood-options">
                  {moods.map((option) => (
                    <button key={option.value} className={`mood-pill ${mood === option.value ? 'active' : ''}`} onClick={() => updateMood(option.value)} aria-pressed={mood === option.value}>
                      <span className="mood-emoji">{option.emoji}</span><span className="mood-text"><strong>{option.label}</strong><small>{option.help}</small></span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <section className={`suggestion-card ${suggested ? 'has-task' : ''}`}>
              <div className="card-orbit orbit-one" /><div className="card-orbit orbit-two" />
              {suggested ? (
                <>
                  <div className="suggestion-topline"><span className="suggestion-kicker"><Sparkles size={14} /> VIỆC PHÙ HỢP VỚI BẠN</span><span className="task-kind">{suggested.isRoutine ? '↻  Lặp lại' : '✓  Một lần'}</span></div>
                  <h2 className="suggested-title">{suggested.title}</h2>
                  <div className="suggested-meta">
                    <span><Clock3 size={14} /> {suggested.timeOfDay.map((value) => timeLabels[value]).join(' · ')}</span>
                    <span><Flame size={14} /> {suggested.mood.map((value) => moodLabels[value]).join(' · ')}</span>
                  </div>
                  <div className="suggested-actions">
                    <button className="button button-complete" onClick={() => void completeTask(suggested)}><Check size={18} strokeWidth={2.6} /> Xong việc này</button>
                    <button className="button button-skip" onClick={() => { const next = suggested.id === undefined ? excludedIds : [...new Set([...excludedIds, suggested.id])]; setExcludedIds(next); suggestNext(next) }}><ArrowLeftRight size={16} /> Việc khác</button>
                    <button className="suggestion-edit" aria-label="Sửa việc được gợi ý" onClick={() => { setEditingTask(suggested); setModalOpen(true) }}><Pencil size={16} /></button>
                  </div>
                  <p className="gentle-note">Không cần hoàn hảo. Bắt đầu một chút là đủ.</p>
                </>
              ) : (
                <div className="empty-suggestion">
                  <div className="sparkle-bubble"><Sparkles size={24} /></div>
                  <p className="suggestion-kicker">SẴN SÀNG CHƯA?</p>
                  <h2>Mình chọn giúp bạn<br />một việc nhé.</h2>
                  <p>Để danh sách dài ở đây. Bạn chỉ cần bắt đầu từ một việc.</p>
                  <button className="button button-generate" onClick={() => suggestNext()}><Sparkles size={17} /> Gợi ý một việc <span>→</span></button>
                  {taskList.length === 0 && <button className="sample-link" onClick={() => void loadSampleTasks()}>Chưa có việc nào? Nạp danh sách mẫu <span>↗</span></button>}
                </div>
              )}
            </section>

            <div className="below-card">
              <span><CheckCheck size={16} /> {completedCount > 0 ? `Bạn đã hoàn thành ${completedCount} việc — tuyệt lắm!` : 'Mỗi việc hoàn thành là một chút tiến bộ.'}</span>
              <button onClick={() => setTab('tasks')}>Quản lý danh sách <span>→</span></button>
            </div>
          </section>
        ) : (
          <section className="list-layout">
            <div className="list-heading">
              <div><p className="eyebrow"><span className="eyebrow-line" /> GÓC NHỎ CỦA BẠN</p><h1>Danh sách việc</h1><p className="intro-copy">Thêm mọi thứ bạn muốn làm. DoSomething sẽ chọn một việc phù hợp.</p></div>
              <button className="button button-primary add-task-button" onClick={() => { setEditingTask(undefined); setModalOpen(true) }}><Plus size={18} /> Thêm việc</button>
            </div>

            <div className="list-toolbar">
              <div className="filter-tabs" role="tablist" aria-label="Lọc danh sách">
                {([
                  ['all', 'Tất cả'], ['routine', 'Lặp lại'], ['once', 'Một lần'], ['done', 'Đã xong'],
                ] as [Filter, string][]).map(([key, label]) => (
                  <button key={key} role="tab" aria-selected={filter === key} className={`filter-tab ${filter === key ? 'active' : ''}`} onClick={() => setFilter(key)}>{label}<span>{key === 'all' ? taskList.length : key === 'routine' ? taskList.filter((task) => task.isRoutine).length : key === 'once' ? taskList.filter((task) => !task.isRoutine).length : completedCount}</span></button>
                ))}
              </div>
              <div className="backup-actions">
                <button className="button button-outline" onClick={() => downloadBackup(taskList)} disabled={taskList.length === 0}><ArrowDownToLine size={15} /> Xuất JSON</button>
                <button className="button button-outline" onClick={() => importRef.current?.click()}><Upload size={15} /> Nhập JSON</button>
                <input ref={importRef} className="visually-hidden" type="file" accept="application/json,.json" onChange={(event) => void importFile(event.target.files?.[0])} />
              </div>
            </div>

            {filteredTasks.length === 0 ? (
              <div className="list-empty">
                <div className="empty-list-icon"><ListTodo size={25} /></div>
                <h2>{taskList.length === 0 ? 'Danh sách của bạn đang trống' : 'Chưa có việc nào ở đây'}</h2>
                <p>{taskList.length === 0 ? 'Thêm một việc bạn muốn làm, hoặc bắt đầu với vài gợi ý có sẵn.' : 'Thử chọn bộ lọc khác nhé.'}</p>
                {taskList.length === 0 && <div className="empty-list-actions"><button className="button button-primary" onClick={() => { setEditingTask(undefined); setModalOpen(true) }}><Plus size={17} /> Thêm việc đầu tiên</button><button className="button button-quiet" onClick={() => void loadSampleTasks()}><Sparkles size={16} /> Nạp việc mẫu</button></div>}
              </div>
            ) : (
              <div className="task-list">
                {filteredTasks.map((task) => (
                  <article className={`task-row ${task.done ? 'is-done' : ''}`} key={task.id}>
                    <button className={`task-check ${task.done || (task.isRoutine && task.lastDoneAt !== undefined) ? 'checked' : ''}`} aria-label={task.done || task.lastDoneAt ? 'Bỏ đánh dấu hoàn thành' : 'Đánh dấu hoàn thành'} onClick={() => void toggleTask(task)}>
                      {task.done || (task.isRoutine && task.lastDoneAt !== undefined) ? <Check size={17} /> : <Circle size={19} />}
                    </button>
                    <div className="task-main">
                      <div className="task-title-line"><h3>{task.title}</h3><span className={`task-kind ${task.isRoutine ? 'routine-kind' : 'once-kind'}`}>{task.isRoutine ? '↻ Lặp lại' : '✓ Một lần'}</span></div>
                      <div className="task-tags">
                        {task.timeOfDay.map((value) => <span className="mini-tag" key={value}><Clock3 size={12} />{timeLabels[value]}</span>)}
                        {task.mood.map((value) => <span className="mini-tag mood-tag" key={value}><span className={`tag-dot ${value}`} />{moodLabels[value]}</span>)}
                        {task.isRoutine && <span className="task-cooldown">Mỗi {task.cooldownDays} ngày</span>}
                      </div>
                    </div>
                    <div className="task-row-actions">
                      <button className="icon-button" aria-label={`Sửa ${task.title}`} onClick={() => { setEditingTask(task); setModalOpen(true) }}><Pencil size={16} /></button>
                      <button className="icon-button delete-button" aria-label={`Xoá ${task.title}`} onClick={() => void removeTask(task)}><Trash2 size={16} /></button>
                    </div>
                  </article>
                ))}
              </div>
            )}

            <div className="privacy-note"><span className="online-dot" /> Dữ liệu chỉ nằm trên thiết bị này. <span>Xuất JSON để sao lưu hoặc chuyển sang thiết bị khác.</span></div>
          </section>
        )}
      </main>

      <footer className="app-footer"><span>DoSomething</span><span>Được lưu an toàn trên thiết bị của bạn</span></footer>

      {(toast || error) && <div className={`toast ${error ? 'toast-error' : ''}`} role="status">{error ? <X size={16} /> : <Check size={16} />}{toast || error}</div>}
      {modalOpen && <TaskModal task={editingTask} onClose={() => setModalOpen(false)} onSave={saveTask} />}
    </div>
  )
}

export default App
