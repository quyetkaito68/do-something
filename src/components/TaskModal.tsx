import { useState, type FormEvent } from 'react'
import { X } from 'lucide-react'
import type { MoodLevel, Task, TaskInput, TimeOfDay } from '../types'

const timeOptions: { value: TimeOfDay; label: string }[] = [
  { value: 'morning', label: 'Buổi sáng' },
  { value: 'afternoon', label: 'Buổi chiều' },
  { value: 'evening', label: 'Buổi tối' },
  { value: 'any', label: 'Bất kỳ lúc nào' },
]

const moodOptions: { value: MoodLevel; label: string }[] = [
  { value: 'lazy', label: 'Lười / nhẹ' },
  { value: 'normal', label: 'Bình thường' },
  { value: 'focus', label: 'Tập trung' },
]

type Props = {
  task?: Task
  onClose: () => void
  onSave: (task: TaskInput) => Promise<void>
}

export default function TaskModal({ task, onClose, onSave }: Props) {
  const [title, setTitle] = useState(task?.title ?? '')
  const [isRoutine, setIsRoutine] = useState(task?.isRoutine ?? true)
  const [cooldownDays, setCooldownDays] = useState(task?.cooldownDays ?? 1)
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay[]>(task?.timeOfDay ?? ['any'])
  const [mood, setMood] = useState<MoodLevel[]>(task?.mood ?? ['lazy', 'normal'])
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  function toggleValue<T extends string>(values: T[], value: T, update: (next: T[]) => void) {
    if (value === 'any') {
      update([value])
      return
    }
    if (values.includes(value)) {
      if (values.length > 1) update(values.filter((item) => item !== value))
    } else {
      update([...values.filter((item) => item !== 'any'), value])
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!title.trim()) {
      setError('Hãy đặt tên cho việc cần làm.')
      return
    }
    setSaving(true)
    setError('')
    try {
      await onSave({
        id: task?.id,
        title: title.trim(),
        isRoutine,
        cooldownDays: isRoutine ? Math.max(1, cooldownDays) : 1,
        timeOfDay,
        mood,
        createdAt: task?.createdAt,
        lastDoneAt: task?.lastDoneAt,
        done: task?.done ?? false,
      })
      onClose()
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Không thể lưu việc này.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="task-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div className="modal-heading">
          <div>
            <p className="eyebrow">{task ? 'CHỈNH SỬA' : 'THÊM MỚI'}</p>
            <h2 id="modal-title">{task ? 'Sửa việc này' : 'Thêm một việc'}</h2>
          </div>
          <button className="icon-button" type="button" aria-label="Đóng" onClick={onClose}><X size={19} /></button>
        </div>

        <form onSubmit={submit}>
          <label className="field-label" htmlFor="task-title">Tên việc</label>
          <input
            id="task-title"
            autoFocus
            maxLength={120}
            placeholder="Ví dụ: Đọc sách 10 phút"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />

          <div className="field-label">Loại việc</div>
          <div className="choice-row">
            <button type="button" className={`choice-card ${isRoutine ? 'selected' : ''}`} onClick={() => setIsRoutine(true)}>
              <span className="choice-icon">↻</span><span><strong>Lặp lại</strong><small>Việc làm định kỳ</small></span>
            </button>
            <button type="button" className={`choice-card ${!isRoutine ? 'selected' : ''}`} onClick={() => setIsRoutine(false)}>
              <span className="choice-icon">✓</span><span><strong>Một lần</strong><small>Việc làm một lần</small></span>
            </button>
          </div>

          {isRoutine && (
            <label className="field-label cooldown-field">
              Lặp lại sau
              <span className="number-control">
                <input type="number" min={1} max={365} value={cooldownDays} onChange={(event) => setCooldownDays(Number(event.target.value))} />
                <span>ngày</span>
              </span>
            </label>
          )}

          <fieldset>
            <legend>Khung giờ phù hợp</legend>
            <div className="tag-options">
              {timeOptions.map((option) => (
                <button key={option.value} type="button" className={`tag-option ${timeOfDay.includes(option.value) ? 'active' : ''}`} onClick={() => toggleValue(timeOfDay, option.value, setTimeOfDay)}>
                  {option.label}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend>Mức năng lượng</legend>
            <div className="tag-options">
              {moodOptions.map((option) => (
                <button key={option.value} type="button" className={`tag-option ${mood.includes(option.value) ? 'active' : ''}`} onClick={() => toggleValue(mood, option.value, setMood)}>
                  {option.label}
                </button>
              ))}
            </div>
          </fieldset>

          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="modal-actions">
            <button type="button" className="button button-quiet" onClick={onClose}>Huỷ</button>
            <button type="submit" className="button button-primary" disabled={saving}>{saving ? 'Đang lưu…' : 'Lưu việc'}</button>
          </div>
        </form>
      </section>
    </div>
  )
}
