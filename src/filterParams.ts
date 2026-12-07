import type { NoteFilterPatch, NotesFilters } from "./types"

export const PER_PAGE_OPTIONS = [10, 20, 50] as const

export const DEFAULT_FILTERS: NotesFilters = {
  search: "",
  showHidden: false,
  sort: "desc",
  perPage: 10,
  page: 1,
}

function isPerPage(value: number): boolean {
  return (PER_PAGE_OPTIONS as readonly number[]).includes(value)
}

// Frontend filters live in the URL. These helpers are the only place that
// knows how they are encoded, so the API layer can translate them separately.
export function readFilters(params: URLSearchParams): NotesFilters {
  const perPage = Number(params.get("perPage"))
  const page = Number(params.get("page"))

  return {
    search: params.get("search") ?? "",
    showHidden: params.get("showHidden") === "true",
    sort: params.get("sort") === "asc" ? "asc" : "desc",
    perPage: isPerPage(perPage) ? perPage : DEFAULT_FILTERS.perPage,
    page: Number.isInteger(page) && page > 0 ? page : DEFAULT_FILTERS.page,
  }
}

export function readSelectedTags(params: URLSearchParams): string[] {
  const raw = params.get("tags")
  if (!raw) return []

  return raw
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean)
}

export function setFilterValues(
  prev: URLSearchParams,
  patch: NoteFilterPatch
): URLSearchParams {
  const next = new URLSearchParams(prev)
  const current = readFilters(prev)

  if ("search" in patch) {
    const search = patch.search ?? ""
    if (search) next.set("search", search)
    else next.delete("search")
  }

  if ("showHidden" in patch) {
    if (patch.showHidden) next.set("showHidden", "true")
    else next.delete("showHidden")
  }

  if ("tags" in patch) {
    const tags = patch.tags ?? []
    if (tags.length > 0) next.set("tags", tags.join(","))
    else next.delete("tags")
  }

  // sort, perPage and page are always present; any change other than a page
  // change returns the user to the first page.
  next.set("sort", patch.sort ?? current.sort)
  next.set("perPage", String(patch.perPage ?? current.perPage))

  const page = "page" in patch ? patch.page : 1
  next.set("page", String(page && page > 0 ? page : DEFAULT_FILTERS.page))

  return next
}

export function withDefaultFilters(params: URLSearchParams): URLSearchParams {
  return setFilterValues(params, {
    ...readFilters(params),
    tags: readSelectedTags(params),
  })
}
