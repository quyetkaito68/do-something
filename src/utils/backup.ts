import type { MoodLevel, Task, TimeOfDay } from '../types'

const moods: MoodLevel[] = ['lazy', 'normal', 'focus']
const times: TimeOfDay[] = ['morning', 'afternoon', 'evening', 'any']

function isTask(value: unknown): value is Task {
  if (!value || typeof value !== 'object') return false
  const task = value as Partial<Task>
  return (
    typeof task.title === 'string' &&
    task.title.trim().length > 0 &&
    typeof task.isRoutine === 'boolean' &&
    Array.isArray(task.timeOfDay) &&
    task.timeOfDay.length > 0 &&
    task.timeOfDay.every((time) => times.includes(time)) &&
    Array.isArray(task.mood) &&
    task.mood.length > 0 &&
    task.mood.every((mood) => moods.includes(mood)) &&
    typeof task.cooldownDays === 'number' &&
    Number.isFinite(task.cooldownDays) &&
    task.cooldownDays >= 1 &&
    typeof task.done === 'boolean' &&
    typeof task.createdAt === 'number' &&
    Number.isFinite(task.createdAt) &&
    (task.id === undefined || typeof task.id === 'number') &&
    (task.lastDoneAt === undefined || typeof task.lastDoneAt === 'number')
  )
}

export async function readBackup(file: File): Promise<Task[]> {
  const parsed: unknown = JSON.parse(await file.text())
  if (!Array.isArray(parsed) || !parsed.every(isTask)) {
    throw new Error('Tệp không đúng định dạng DoSomething hoặc có dữ liệu không hợp lệ.')
  }
  return parsed.map(({ id: _id, ...task }) => task)
}

export function downloadBackup(tasks: Task[]): void {
  const file = new Blob([JSON.stringify(tasks, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = `dosomething-backup-${new Date().toISOString().slice(0, 10)}.json`
  link.click()
  URL.revokeObjectURL(url)
}
