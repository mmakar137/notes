import { memo, useEffect, useId, useRef, useState } from "react"
import type { SetURLSearchParams } from "react-router"
import type { NoteFilterPatch, NotesSort } from "../types"
import {
  PER_PAGE_OPTIONS,
  readFilters,
  readSelectedTags,
  setFilterValues,
} from "../filterParams"

interface Props {
  filters: URLSearchParams
  setFilters: SetURLSearchParams
  allTags: string[]
}

function NoteFilterForm({ filters, setFilters, allTags }: Props) {
  const values = readFilters(filters)
  const selectedTags = readSelectedTags(filters)
  const [tagsOpen, setTagsOpen] = useState(false)
  const [tagQuery, setTagQuery] = useState("")
  const [activeIndex, setActiveIndex] = useState(-1)
  const tagContainerRef = useRef<HTMLDivElement>(null)
  const tagTriggerRef = useRef<HTMLButtonElement>(null)
  const tagSearchRef = useRef<HTMLInputElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const showHiddenRef = useRef<HTMLInputElement>(null)
  const listboxId = useId()
  const optionId = (index: number) => `${listboxId}-option-${index}`
  const query = tagQuery.trim().toLowerCase()
  const filteredTags = query
    ? allTags.filter((tag) => tag.toLowerCase().includes(query))
    : allTags
  const activeOptionIndex =
    activeIndex >= 0 && activeIndex < filteredTags.length ? activeIndex : -1

  const updateFilters = (patch: NoteFilterPatch) => {
    setFilters((prev) => setFilterValues(prev, patch))
  }

  // The text input and checkbox stay uncontrolled so users can type spaces
  // freely (and keep focus). Sync them only when the URL changes externally,
  // for example after following the header "Notes" link or going back.
  useEffect(() => {
    if (searchRef.current && searchRef.current.value !== values.search) {
      searchRef.current.value = values.search
    }
  }, [values.search])

  useEffect(() => {
    if (showHiddenRef.current) {
      showHiddenRef.current.checked = values.showHidden
    }
  }, [values.showHidden])

  useEffect(() => {
    if (!tagsOpen) return
    const handlePointerDown = (event: PointerEvent) => {
      if (!tagContainerRef.current?.contains(event.target as Node)) {
        setTagsOpen(false)
        setTagQuery("")
        setActiveIndex(-1)
      }
    }
    document.addEventListener("pointerdown", handlePointerDown)
    return () => document.removeEventListener("pointerdown", handlePointerDown)
  }, [tagsOpen])

  const handleTagToggle = (tag: string) => {
    const next = selectedTags.includes(tag)
      ? selectedTags.filter((t) => t !== tag)
      : [...selectedTags, tag]
    updateFilters({ tags: next })
  }

  const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape" || e.key === "Tab") {
      setTagsOpen(false)
      setTagQuery("")
      setActiveIndex(-1)
      if (e.key === "Escape") {
        e.preventDefault()
        tagTriggerRef.current?.focus()
      }
      return
    }
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setActiveIndex((index) => Math.min(index + 1, filteredTags.length - 1))
      return
    }
    if (e.key === "ArrowUp") {
      e.preventDefault()
      setActiveIndex((index) => Math.max(index - 1, -1))
      return
    }
    if (e.key === "Enter") {
      e.preventDefault()
      const tag = filteredTags[activeOptionIndex]
      if (tag) handleTagToggle(tag)
    }
  }

  const controlClass =
    "rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text)] transition-colors duration-150 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/10"

  return (
    <section className="flex w-full flex-col gap-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-sm">
      <h2 className="text-sm font-semibold tracking-wide text-slate-500 dark:text-slate-400 uppercase">
        Filters
      </h2>

      <div className="flex flex-wrap items-center gap-3">
        <input
          ref={searchRef}
          type="text"
          placeholder="Search"
          defaultValue={values.search}
          onChange={(e) => updateFilters({ search: e.target.value })}
          className={controlClass}
        />

        <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
          <input
            ref={showHiddenRef}
            type="checkbox"
            defaultChecked={values.showHidden}
            onChange={(e) => updateFilters({ showHidden: e.target.checked })}
            className="h-4 w-4 cursor-pointer accent-blue-600"
          />
          Show Hidden
        </label>

        <select
          value={values.sort}
          onChange={(e) => updateFilters({ sort: e.target.value as NotesSort })}
          className={controlClass}
        >
          <option value="desc">Newest first</option>
          <option value="asc">Oldest first</option>
        </select>

        <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
          Per page
          <select
            value={values.perPage}
            onChange={(e) => updateFilters({ perPage: Number(e.target.value) })}
            className={controlClass}
          >
            {PER_PAGE_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div ref={tagContainerRef} className="relative w-64">
        <button
          ref={tagTriggerRef}
          type="button"
          aria-haspopup="listbox"
          aria-expanded={tagsOpen}
          aria-controls={listboxId}
          disabled={allTags.length === 0}
          onClick={() => {
            setTagsOpen((open) => !open)
            setTagQuery("")
            setActiveIndex(-1)
          }}
          className={`${controlClass} flex cursor-pointer items-center gap-2 disabled:cursor-not-allowed disabled:opacity-60`}
        >
          <span>Tags</span>
          <span className="rounded-full bg-slate-100 dark:bg-slate-700 px-2 py-0.5 text-xs font-medium text-slate-600 dark:text-slate-400">
            {allTags.length === 0
              ? "No tags"
              : selectedTags.length === 0
                ? "All"
                : `${selectedTags.length} selected`}
          </span>
          <span aria-hidden="true">?</span>
        </button>

        {tagsOpen && allTags.length > 0 && (
          <div className="absolute z-10 mt-2 w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] p-2 shadow-lg">
            <input
              ref={tagSearchRef}
              autoFocus
              type="text"
              aria-label="Search tags"
              aria-controls={listboxId}
              aria-activedescendant={
                activeOptionIndex >= 0 ? optionId(activeOptionIndex) : undefined
              }
              placeholder="Search tags"
              value={tagQuery}
              onChange={(e) => {
                setTagQuery(e.target.value)
                setActiveIndex(-1)
              }}
              onKeyDown={handleTagKeyDown}
              className={`${controlClass} w-full`}
            />
            <div
              id={listboxId}
              role="listbox"
              aria-label="Tags"
              aria-multiselectable="true"
              className="mt-2 max-h-60 overflow-y-auto"
            >
              {filteredTags.map((tag, index) => {
                const selected = selectedTags.includes(tag)
                return (
                  <div
                    key={tag}
                    id={optionId(index)}
                    role="option"
                    aria-selected={selected}
                    onClick={() => handleTagToggle(tag)}
                    onMouseEnter={() => setActiveIndex(index)}
                    className={`flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors duration-150 hover:bg-slate-100 dark:hover:bg-slate-700 ${
                      index === activeOptionIndex ? "bg-blue-50 dark:bg-slate-800" : ""
                    } ${
                      selected
                        ? "font-medium text-blue-700 dark:text-blue-300"
                        : "text-slate-700 dark:text-slate-200"
                    }`}
                  >
                    <span aria-hidden="true" className="w-3">
                      {selected ? "?" : ""}
                    </span>
                    {tag}
                  </div>
                )
              })}
              {filteredTags.length === 0 && allTags.length > 0 && (
                <p className="px-2 py-3 text-sm text-slate-500 dark:text-slate-400">
                  No tags found
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

export default memo(NoteFilterForm)
