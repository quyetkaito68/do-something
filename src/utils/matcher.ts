import type { MoodLevel, Task, TimeOfDay } from '../types'

export function getCurrentTimeOfDay(date = new Date()): Exclude<TimeOfDay, 'any'> {
  const hour = date.getHours()
  if (hour >= 5 && hour < 12) return 'morning'
  if (hour >= 12 && hour < 18) return 'afternoon'
  return 'evening'
}

export function pickNextTask(
  tasks: Task[],
  currentMood: MoodLevel,
  currentTime: Exclude<TimeOfDay, 'any'>,
  excludedIds: number[],
  now = Date.now(),
): Task | null {
  const matching = tasks.filter((task) => {
    if (!task.isRoutine && task.done) return false
    if (task.isRoutine && task.lastDoneAt !== undefined) {
      const daysSinceDone = (now - task.lastDoneAt) / 86_400_000
      if (daysSinceDone < task.cooldownDays) return false
    }

    return (
      task.mood.includes(currentMood) &&
      (task.timeOfDay.includes('any') || task.timeOfDay.includes(currentTime))
    )
  })

  const available = matching.filter((task) => task.id === undefined || !excludedIds.includes(task.id))
  const pool = available.length > 0 ? available : matching
  if (pool.length === 0) return null

  return pool[Math.floor(Math.random() * pool.length)]
}
