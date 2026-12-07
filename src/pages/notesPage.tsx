import NoteCard from "../components/NoteCard"
import type { Note, NoteDTO, NoteFilters } from "../types"
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { useWindowVirtualizer } from "@tanstack/react-virtual"
import { DB_LINK, mapNoteFromDTO, OWN_NOTES_ONLY_MESSAGE } from "../utils"
import NoteFilterForm from "../components/NoteFilterForm"
import { useAuthStore } from "../store/authState"
import { useToastStore } from "../store/toastState"
import { Navigate } from "react-router"

export default function NotesPage() {
  const user = useAuthStore((state) => state.user)
  const addToast = useToastStore((state) => state.addToast)
  const [notes, setNotes] = useState<Note[]>([])
  const [error, setError] = useState("")
  const [filters, setFilters] = useState<NoteFilters>({
    sort: (params) => params.set("_sort", "-createdAt"),
  })
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const listRef = useRef<HTMLDivElement>(null)
  const [columns, setColumns] = useState(1)
  const [scrollMargin, setScrollMargin] = useState(0)

  const handleFilterChange = useCallback(
    (filter: string, fn: (params: URLSearchParams) => void) => {
      setFilters((prev) => ({ ...prev, [filter]: fn }))
    },
    []
  )

  useEffect(() => {
    if (!user) return

    const controller = new AbortController()
    const params = Object.values(filters).reduce(
      (acc, fn) => {
        fn(acc)
        return acc
      },
      new URLSearchParams()
    )

    const query = params.toString() ? `?${params.toString()}` : ""

    fetch(`${DB_LINK}/notes${query}`, { signal: controller.signal })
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
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return
        setError(
          "Could not load notes. Is the server running (npm run db)?"
        )
      })

    return () => controller.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters, user?.id])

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

  useLayoutEffect(() => {
    const el = listRef.current
    if (!el) return

    const update = () => {
      const width = el.clientWidth
      const gap = 20
      const minCardWidth = 260
      const nextColumns = Math.max(1, Math.floor((width + gap) / (minCardWidth + gap)))
      setColumns((prev) => (prev === nextColumns ? prev : nextColumns))
      setScrollMargin(el.offsetTop)
    }

    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [visibleNotes.length])

  const rowCount = Math.ceil(visibleNotes.length / columns)
  const rowVirtualizer = useWindowVirtualizer({
    count: rowCount,
    estimateSize: () => 220,
    overscan: 2,
    scrollMargin,
  })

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
        <div ref={listRef} className="w-full">
          <div
            style={{
              height: `${rowVirtualizer.getTotalSize()}px`,
              width: "100%",
              position: "relative",
            }}
          >
            {rowVirtualizer.getVirtualItems().map((virtualRow) => {
              const start = virtualRow.index * columns
              const rowNotes = visibleNotes.slice(start, start + columns)

              return (
                <div
                  key={virtualRow.key}
                  data-index={virtualRow.index}
                  ref={rowVirtualizer.measureElement}
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: "100%",
                    transform: `translateY(${virtualRow.start - scrollMargin}px)`,
                  }}
                >
                  <div
                    className="grid gap-5 pb-5"
                    style={{
                      gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
                    }}
                  >
                    {rowNotes.map((note) => (
                      <NoteCard key={note.id} note={note} onDelete={handleDelete} />
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
