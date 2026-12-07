import NoteCard from "../components/NoteCard"
import type { Note, NoteDTO, NoteFilters } from "../types"
import { useCallback, useEffect, useMemo, useState } from "react"
import { DB_LINK, mapNoteFromDTO, OWN_NOTES_ONLY_MESSAGE } from "../utils"
import NoteFilterForm from "../components/NoteFilterForm"
import { useAuthStore } from "../store/authState"
import { useToastStore } from "../store/toastState"
import { Navigate } from "react-router"
import useDebounce from "../hooks/useDebounce"

export default function NotesPage() {
  const user = useAuthStore((state) => state.user)
  const addToast = useToastStore((state) => state.addToast)
  const [notes, setNotes] = useState<Note[]>([])
  const [error, setError] = useState("")
  const [filters, setFilters] = useState<NoteFilters>({
    sort: (params) => params.set("_sort", "-createdAt"),
  })
  const debouncedFilters = useDebounce(filters)
  const [selectedTags, setSelectedTags] = useState<string[]>([])

  const handleFilterChange = useCallback(
    (filter: string, fn: (params: URLSearchParams) => void) => {
      setFilters((prev) => ({ ...prev, [filter]: fn }))
    },
    []
  )

  const refetchNotes = () => {
    if (!user) {
      return Promise.resolve()
    }

    const params = Object.values(debouncedFilters).reduce(
      (acc, fn) => {
        fn(acc)
        return acc
      },
      new URLSearchParams()
    )

    const query = params.toString() ? `?${params.toString()}` : ""

    return fetch(`${DB_LINK}/notes${query}`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.json()
      })
      .then((data: NoteDTO[]) => {
        setNotes(
          data
            .map(mapNoteFromDTO)
            .filter((note) => note.authorId === user.id)
        )
        setError("")
      })
      .catch(() =>
        setError(
          "Could not load notes. Is the server running (npm run db)?"
        )
      )
  }

  useEffect(() => {
    refetchNotes()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedFilters, user?.id])

  const allTags = useMemo(
    () => Array.from(new Set(notes.flatMap((n) => n.tags))),
    [notes]
  )

  const visibleNotes = useMemo(
    () =>
      selectedTags.length === 0
        ? notes
        : notes.filter((note) =>
            selectedTags.every((tag) => note.tags.includes(tag))
          ),
    [notes, selectedTags]
  )

  const handleDelete = useCallback(
    (note: Note) => {
      if (note.authorId !== user?.id) {
        setError(OWN_NOTES_ONLY_MESSAGE)
        return
      }

      fetch(`${DB_LINK}/notes/${note.id}`, { method: "DELETE" })
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`)
          setNotes((prev) => prev.filter((item) => item.id !== note.id))
          addToast(`Note "${note.title}" deleted`)
          setError("")
        })
        .catch(() => setError("Could not delete the note."))
    },
    [addToast, user?.id]
  )

  if (!user) {
    return <Navigate to="/login" />
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-[1080px] flex-col items-center px-5 py-14">
      <h1 className="mb-9 text-center text-[2.25rem] font-bold tracking-[-0.025em] text-[var(--color-text)]">
        Notes
      </h1>
      <NoteFilterForm
        onFilterChange={handleFilterChange}
        allTags={allTags}
        selectedTags={selectedTags}
        onTagsChange={setSelectedTags}
      />
      {error && (
        <p className="mb-6 w-full max-w-[560px] rounded-[10px] border border-red-500/20 bg-[var(--color-error-bg)] px-4 py-3 text-[0.9rem] text-[var(--color-error-text)]">
          {error}
        </p>
      )}
      {visibleNotes.length === 0 ? (
        <p>No notes found</p>
      ) : (
        <div className="grid w-full grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-5">
          {visibleNotes.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              onDelete={handleDelete}
            ></NoteCard>
          ))}
        </div>
      )}
    </div>
  )
}
