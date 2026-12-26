import { useState, type FormEvent } from 'react'
import { SearchIcon } from '../atoms/icons/SearchIcon'

type SearchBarProps = {
  initialValue: string
  onSearch: (query: string) => void
}

export function SearchBar({ initialValue, onSearch }: SearchBarProps) {
  const [value, setValue] = useState(initialValue)

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    onSearch(value.trim())
  }

  return (
    <form
      role="search"
      onSubmit={handleSubmit}
      className="flex items-center gap-4 rounded bg-surface px-4 py-2 text-ink-soft focus-within:outline-2 focus-within:outline-primary"
    >
      <SearchIcon />
      <input
        type="search"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        maxLength={200}
        aria-label="Buscar posts"
        placeholder="Digite o que você procura"
        className="min-w-0 flex-1 bg-transparent py-1 text-base outline-none placeholder:text-ink-soft lg:text-xl"
      />
    </form>
  )
}
