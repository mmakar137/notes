export interface Note {
  id: string
  authorId?: string
  title: string
  content: string
  createdAt: Date
  hidden: boolean
  tags: string[]
}

export interface NoteDTO {
  id: string
  authorId?: string
  title: string
  content: string
  createdAt: string
  hidden: boolean
  tags: string[]
}

export type NotesSort = "desc" | "asc"

export interface NotesFilters {
  search: string
  showHidden: boolean
  sort: NotesSort
  perPage: number
  page: number
}

export interface NoteFilterPatch extends Partial<NotesFilters> {
  tags?: string[]
}

export interface User {
  "id": string
  "email": string
  "password": string
}
