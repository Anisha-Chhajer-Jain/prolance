"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

type SearchResult = { id: string; title: string; subtitle: string; href: string; type: string };

export default function GlobalSearch() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [resultsQuery, setResultsQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [error, setError] = useState("");
  const [errorQuery, setErrorQuery] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`, { signal: controller.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Search is unavailable.");
        setResults(data.results);
        setResultsQuery(trimmed);
        setActiveIndex(-1);
        setError("");
        setErrorQuery("");
      } catch (searchError) {
        if (searchError instanceof Error && searchError.name !== "AbortError") {
          setError(searchError.message);
          setErrorQuery(trimmed);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 250);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setOpen(false);
      setActiveIndex(-1);
    }

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      if (resultsQuery !== query.trim() || results.length === 0) return;
      setActiveIndex((index) => {
        if (event.key === "ArrowDown") return index < results.length - 1 ? index + 1 : 0;
        return index > 0 ? index - 1 : results.length - 1;
      });
    }

    if (event.key === "Enter" && resultsQuery === query.trim() && results[0]) {
      const selected = results[activeIndex] ?? results[0];
      router.push(selected.href);
      setOpen(false);
      setActiveIndex(-1);
    }
  }

  const hasResults = resultsQuery === query.trim();
  const activeResult = hasResults ? results[activeIndex] : undefined;

  return (
    <div className="relative hidden w-full max-w-sm sm:block">
      <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
      <input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onFocus={() => setOpen(true)}
        onKeyDown={handleKeyDown}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open && query.trim().length >= 2}
        aria-controls="workspace-search-results"
        aria-activedescendant={activeResult ? `search-option-${activeResult.type}-${activeResult.id}` : undefined}
        placeholder="Search clients, projects, tasks..."
        aria-label="Search your workspace"
        className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3 text-sm outline-none focus:border-violet-400 focus:bg-white"
      />
      {open && query.trim().length >= 2 && (
        <div className="absolute left-0 right-0 top-12 z-30 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
          {errorQuery === query.trim() ? <p role="alert" className="p-4 text-sm text-red-600">{error}</p> : loading || resultsQuery !== query.trim() ? (
            <p role="status" className="p-4 text-sm text-slate-500">Searching...</p>
          ) : hasResults && results.length ? (
            <div id="workspace-search-results" role="listbox" aria-label="Search results" className="max-h-80 overflow-y-auto p-1">
              {results.map((result, index) => (
                <Link
                  key={`${result.type}-${result.id}`}
                  id={`search-option-${result.type}-${result.id}`}
                  role="option"
                  aria-selected={index === activeIndex}
                  href={result.href}
                  onClick={() => setOpen(false)}
                  className={`flex items-start justify-between gap-3 rounded-lg px-3 py-2.5 hover:bg-violet-50 ${index === activeIndex ? "bg-violet-50" : ""}`}
                >
                  <span className="min-w-0"><span className="block truncate text-sm font-medium text-slate-800">{result.title}</span><span className="mt-0.5 block truncate text-xs text-slate-500">{result.subtitle}</span></span>
                  <span className="shrink-0 rounded-full bg-slate-100 px-2 py-1 text-[10px] text-slate-500">{result.type}</span>
                </Link>
              ))}
            </div>
          ) : <p role="status" className="p-4 text-sm text-slate-500">No matching records.</p>}
        </div>
      )}
    </div>
  );
}
