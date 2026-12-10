import { readFilters } from "./filterParams"
import type { Note, NoteDTO } from "./types"

export const DB_LINK = "http://localhost:3000"
export const OWN_NOTES_ONLY_MESSAGE = "You can only work with your own notes."
export const NOTE_ACCESS_MESSAGE = `Note not found. ${OWN_NOTES_ONLY_MESSAGE}`

export interface NotesPageResult {
  notes: Note[]
  pages: number
  items: number
}

export async function fetchNotes(
  filters: URLSearchParams,
  userId: string,
  signal?: AbortSignal
): Promise<NotesPageResult> {
  const values = readFilters(filters)
  const params = new URLSearchParams()
  params.set("_sort", values.sort === "asc" ? "createdAt" : "-createdAt")
  params.set("_per_page", String(values.perPage))
  params.set("_page", String(values.page))

  if (!values.showHidden) {
    params.set("hidden", "false")
  }

  // Use _where for authorId so json-server compares strings as strings.
  // Plain `authorId=1` is coerced to a number and won't match seeded "1".
  const where: {
    authorId: { eq: string }
    or?: Array<{ title: { contains: string } } | { content: { contains: string } }>
  } = { authorId: { eq: userId } }

  const search = values.search.trim()
  if (search) {
    where.or = [
      { title: { contains: search } },
      { content: { contains: search } },
    ]
  }

  params.set("_where", JSON.stringify(where))

  const res = await fetch(`${DB_LINK}/notes?${params.toString()}`, { signal })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)

  const raw = (await res.json()) as
    | NoteDTO[]
    | { data: NoteDTO[]; pages: number; items: number }
  const data = Array.isArray(raw) ? raw : raw.data
  const pages = Array.isArray(raw) ? 1 : raw.pages
  const items = Array.isArray(raw) ? data.length : raw.items

  return {
    notes: data.map(mapNoteFromDTO).filter((note) => note.authorId === userId),
    pages,
    items,
  }
}

// json-server: _where с оператором eq сравнивает строку со строкой.
// Сервер вернёт заметку только если и id, и authorId совпадают,
// поэтому чужой контент не покинет сервер.
export function ownNoteUrl(noteId: string, userId: string): string {
  const where = JSON.stringify({
    id: { eq: noteId },
    authorId: { eq: userId },
  })
  return `${DB_LINK}/notes?_where=${encodeURIComponent(where)}`
}

export function mapNoteFromDTO(note: NoteDTO): Note {
  return {
    id: note.id,
    authorId: note.authorId,
    title: note.title,
    content: note.content,
    createdAt: new Date(note.createdAt),
    hidden: note.hidden,
    tags: note.tags,
  }
}
