import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Chip } from './Chip'
import { cn } from './cn'

type TagInputProps = {
  tags: string[]
  onAdd: (value: string) => void
  onRemove: (value: string) => void
  placeholder: string
  tone?: 'green' | 'red'
  max?: number
  disabled?: boolean
}

export function TagInput({
  tags,
  onAdd,
  onRemove,
  placeholder,
  tone = 'green',
  max = 20,
  disabled = false,
}: TagInputProps) {
  const [draft, setDraft] = useState('')
  const full = tags.length >= max
  const isRed = tone === 'red'

  const submit = () => {
    const parts = draft
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean)
    if (parts.length === 0) {
      setDraft('')
      return
    }
    const current = new Set(tags)
    for (const value of parts) {
      if (current.size >= max) break
      if (current.has(value)) continue
      onAdd(value)
      current.add(value)
    }
    setDraft('')
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              submit()
            }
          }}
          placeholder={full ? `Maximum de ${max} atteint` : placeholder}
          disabled={full || disabled}
          className={cn(
            'h-10 w-full rounded-xl border border-line bg-input px-3 text-sm text-ink placeholder:text-ink-muted focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/15',
            (full || disabled) && 'cursor-not-allowed opacity-60',
          )}
        />
        <button
          type="button"
          onClick={submit}
          disabled={full || disabled}
          aria-label="Ajouter"
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
            isRed
              ? 'border-danger/30 text-danger hover:bg-danger-soft'
              : 'border-primary/30 text-primary hover:bg-primary-soft',
            (full || disabled) && 'cursor-not-allowed opacity-50',
          )}
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      {tags.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {tags.map((tag) => (
            <Chip
              key={tag}
              label={tag}
              tone={isRed ? 'red' : 'green'}
              onRemove={disabled ? undefined : () => onRemove(tag)}
            />
          ))}
        </div>
      ) : null}

      {full ? (
        <p className="text-[11px] text-ink-muted">Maximum de {max} mots-clés.</p>
      ) : null}
    </div>
  )
}
