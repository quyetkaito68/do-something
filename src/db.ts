import Dexie, { type Table } from 'dexie'
import type { Task } from './types'

class NextTaskDatabase extends Dexie {
  tasks!: Table<Task, number>

  constructor() {
    super('next-task')
    this.version(1).stores({
      tasks: '++id, isRoutine, done, createdAt',
    })
  }
}

export const db = new NextTaskDatabase()

export const seedTasks: Omit<Task, 'id'>[] = [
  { title: 'Quét nhà', isRoutine: true, timeOfDay: ['morning', 'afternoon'], mood: ['lazy', 'normal'], cooldownDays: 1, done: false, createdAt: Date.now() },
  { title: 'Dọn nhà tắm', isRoutine: true, timeOfDay: ['afternoon', 'evening'], mood: ['normal', 'focus'], cooldownDays: 3, done: false, createdAt: Date.now() },
  { title: 'Rửa bát', isRoutine: true, timeOfDay: ['any'], mood: ['lazy', 'normal'], cooldownDays: 1, done: false, createdAt: Date.now() },
  { title: 'Dọn bàn làm việc', isRoutine: true, timeOfDay: ['any'], mood: ['lazy', 'normal'], cooldownDays: 1, done: false, createdAt: Date.now() },
  { title: 'Uống một cốc nước và vươn vai 2 phút', isRoutine: true, timeOfDay: ['any'], mood: ['lazy', 'normal'], cooldownDays: 1, done: false, createdAt: Date.now() },
  { title: 'Làm việc sâu 25 phút (chọn một việc khó)', isRoutine: false, timeOfDay: ['morning', 'afternoon'], mood: ['focus'], cooldownDays: 1, done: false, createdAt: Date.now() },
  { title: 'Đọc sách 10 phút', isRoutine: true, timeOfDay: ['evening', 'any'], mood: ['normal', 'focus'], cooldownDays: 1, done: false, createdAt: Date.now() },
  { title: 'Đi bộ nhẹ 10 phút', isRoutine: true, timeOfDay: ['morning', 'afternoon'], mood: ['lazy', 'normal'], cooldownDays: 1, done: false, createdAt: Date.now() },
  { title: 'Viết ra 3 việc quan trọng ngày mai', isRoutine: true, timeOfDay: ['evening'], mood: ['lazy', 'normal'], cooldownDays: 1, done: false, createdAt: Date.now() },
  { title: 'Dọn một góc nhỏ trong phòng', isRoutine: true, timeOfDay: ['any'], mood: ['lazy', 'normal'], cooldownDays: 2, done: false, createdAt: Date.now() },
]
