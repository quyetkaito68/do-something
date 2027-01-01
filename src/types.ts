export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'any'
export type MoodLevel = 'lazy' | 'normal' | 'focus'

export interface Task {
  id?: number
  title: string
  isRoutine: boolean
  timeOfDay: TimeOfDay[]
  mood: MoodLevel[]
  cooldownDays: number
  lastDoneAt?: number
  done: boolean
  createdAt: number
}

export type TaskInput = Omit<Task, 'id' | 'createdAt' | 'lastDoneAt' | 'done'> & {
  id?: number
  createdAt?: number
  lastDoneAt?: number
  done?: boolean
}
