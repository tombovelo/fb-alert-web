import {
  ChevronDown,
  ChevronUp,
  CircleAlert,
  Clock,
  Flag,
  Globe,
  MapPin,
  Minus,
  Plus,
  Save,
  Search,
  Store,
  Tag,
  Users,
  Wallet,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  useAdminCreateUserMonitorMutation,
  useAdminListUserMonitorsQuery,
  useAdminUpdateUserMonitorMutation,
  useCreateMonitorMutation,
  useLazyAdminSuggestSourcesQuery,
  useLazySuggestSourcesQuery,
  useListMonitorsQuery,
  useUpdateMonitorMutation,
} from '../api/api'
import { getErrorMessage } from '../api/client'
import type {
  CreateMonitorInput,
  Monitor,
  SourceSuggestion,
  SourceType,
  UpdateMonitorInput,
} from '../api/types'
import { useAppDispatch } from '../app/hooks'
import { pushToast } from '../features/uiSlice'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { EmptyState, Skeleton } from '../components/ui/Feedback'
import { MarqueeText } from '../components/ui/MarqueeText'
import { PageHeader } from '../components/ui/PageHeader'
import { SegmentedControl } from '../components/ui/SegmentedControl'
import { InlineSpinner } from '../components/ui/Spinner'
import { Switch } from '../components/ui/Switch'
import { TagInput } from '../components/ui/TagInput'
import { TextField } from '../components/ui/TextField'
import { useDebouncedValue } from '../lib/hooks'
import { SOURCE_LABELS } from '../lib/labels'
import { useParams, useSearchParams, useNavigate } from 'react-router-dom'

const INTERVALS = [5, 15, 30, 60]
const SUGGEST_PAGE_SIZE = 5
const FEED_URL = 'https://www.facebook.com/'

const DEFAULT_KEYWORDS = ['trano', 'tsena']
const DEFAULT_CHARACTERISTICS = ['bord de route', 'bdr', 'acce', 'ipetrahana']
const DEFAULT_NEGATIVE_KEYWORDS = ['mitady']

const TYPE_OPTIONS: { key: SourceType; label: string }[] = [
  { key: 'MARKETPLACE', label: SOURCE_LABELS.MARKETPLACE },
  { key: 'FEED', label: SOURCE_LABELS.FEED },
  { key: 'PAGE', label: SOURCE_LABELS.PAGE },
  { key: 'GROUP', label: SOURCE_LABELS.GROUP },
]

function parsePrice(raw: string, label: string): number | undefined {
  const trimmed = raw.trim().replace(',', '.')
  if (trimmed === '') return undefined
  const value = Number(trimmed)
  if (!Number.isFinite(value) || value < 0) {
    throw new Error(`${label} invalide.`)
  }
  return value
}

function FormSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      {[0, 1, 2, 3].map((index) => (
        <div
          key={index}
          className="rounded-2xl border border-line bg-white p-4 sm:p-5"
        >
          <div className="flex items-center gap-3">
            <Skeleton className="h-9 w-9 rounded-xl" />
            <div className="flex-1">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="mt-2 h-3 w-48" />
            </div>
          </div>
          <Skeleton className="mt-4 h-11 w-full" />
          <Skeleton className="mt-3 h-11 w-full" />
        </div>
      ))}
    </div>
  )
}

export function MonitorEditPage() {
  const { id, userId } = useParams<{ id?: string; userId?: string }>()
  const [searchParams] = useSearchParams()
  const templateId = searchParams.get('templateId') ?? undefined
  const navigate = useNavigate()
  const dispatch = useAppDispatch()

  const isAdminMode = Boolean(userId)
  const isEdit = Boolean(id)
  const backTo = isAdminMode
    ? `/admin/users/${encodeURIComponent(userId ?? '')}/monitors`
    : '/monitors'

  const ownList = useListMonitorsQuery(undefined, { skip: isAdminMode })
  const adminList = useAdminListUserMonitorsQuery(userId ?? '', {
    skip: !isAdminMode,
  })
  const listLoading = isAdminMode ? adminList.isLoading : ownList.isLoading
  const listError = isAdminMode ? adminList.error : ownList.error
  const rows = useMemo(
    () => (isAdminMode ? (adminList.data ?? []) : (ownList.data ?? [])),
    [isAdminMode, adminList.data, ownList.data],
  )
  const refetchList = isAdminMode ? adminList.refetch : ownList.refetch

  const [createMonitor] = useCreateMonitorMutation()
  const [updateMonitor] = useUpdateMonitorMutation()
  const [adminCreateMonitor] = useAdminCreateUserMonitorMutation()
  const [adminUpdateMonitor] = useAdminUpdateUserMonitorMutation()
  const [triggerSuggest] = useLazySuggestSourcesQuery()
  const [triggerAdminSuggest] = useLazyAdminSuggestSourcesQuery()

  const [saving, setSaving] = useState(false)
  const [hydrating, setHydrating] = useState(
    isEdit || Boolean(templateId),
  )
  const [formError, setFormError] = useState<string | null>(null)

  const [url, setUrl] = useState('')
  const [sourceKind, setSourceKind] = useState<SourceType | null>('MARKETPLACE')
  const [keywords, setKeywords] = useState<string[]>(DEFAULT_KEYWORDS)
  const [characteristics, setCharacteristics] = useState<string[]>(
    DEFAULT_CHARACTERISTICS,
  )
  const [characteristicsMin, setCharacteristicsMin] = useState(1)
  const [locations, setLocations] = useState<string[]>([])
  const [negativeKeywords, setNegativeKeywords] = useState<string[]>(
    DEFAULT_NEGATIVE_KEYWORDS,
  )
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [interval, setInterval] = useState(5)
  const [isActive, setIsActive] = useState(true)

  const [sourceName, setSourceName] = useState('')
  const [sourceNameUrl, setSourceNameUrl] = useState('')

  const [typingUrl, setTypingUrl] = useState(false)
  const [suggestions, setSuggestions] = useState<SourceSuggestion[]>([])
  const [suggestHasMore, setSuggestHasMore] = useState(false)
  const [suggestNextOffset, setSuggestNextOffset] = useState<number | null>(
    null,
  )
  const [suggestLoading, setSuggestLoading] = useState(false)
  const [suggestShowTop, setSuggestShowTop] = useState(false)
  const [suggestShowBottom, setSuggestShowBottom] = useState(false)
  const suggestScrollRef = useRef<HTMLDivElement | null>(null)
  const suggestRequestIdRef = useRef(0)
  const hydratedKeyRef = useRef<string | null>(null)

  const showBottomChevron =
    suggestShowBottom ||
    (!suggestShowTop &&
      (suggestHasMore || suggestions.length > SUGGEST_PAGE_SIZE))

  const formKey = `${isAdminMode ? (userId ?? '') : 'me'}:${id ?? 'new'}:${templateId ?? ''}`
  const editingMonitor = useMemo(
    () => (isEdit ? rows.find((row) => row.id === id) : undefined),
    [isEdit, rows, id],
  )

  useEffect(() => {
    hydratedKeyRef.current = null
    setHydrating(isEdit || Boolean(templateId))
  }, [formKey, isEdit, templateId])

  useEffect(() => {
    if (listLoading) return
    if (hydratedKeyRef.current === formKey) return

    if (listError) {
      setFormError(getErrorMessage(listError, 'Chargement impossible.'))
      setHydrating(false)
      return
    }

    hydratedKeyRef.current = formKey

    if (isEdit) {
      const found = rows.find((row) => row.id === id)
      if (!found || !found.source) {
        setFormError('Surveillance introuvable.')
        setHydrating(false)
        return
      }
      fillFromMonitor(found, false)
      setHydrating(false)
      return
    }

    if (templateId) {
      const found = rows.find((row) => row.id === templateId)
      if (!found || !found.source) {
        setFormError('Modèle introuvable.')
        setHydrating(false)
        return
      }
      fillFromMonitor(found, true)
    }
    setHydrating(false)

    function fillFromMonitor(monitor: Monitor, asTemplate: boolean) {
      setSourceKind(monitor.source.type)
      if (asTemplate) {
        setUrl(monitor.source.type === 'FEED' ? FEED_URL : '')
        setSourceName('')
        setSourceNameUrl('')
      } else {
        setUrl(monitor.source.url)
        setSourceName(monitor.source.name ?? '')
        setSourceNameUrl(monitor.source.url)
      }
      setKeywords(monitor.keywords ?? [])
      setCharacteristics(monitor.characteristics ?? [])
      setCharacteristicsMin(monitor.characteristicsMin ?? 1)
      setLocations(monitor.locations ?? [])
      setNegativeKeywords(monitor.negativeKeywords ?? [])
      setMinPrice(monitor.minPrice != null ? String(monitor.minPrice) : '')
      setMaxPrice(monitor.maxPrice != null ? String(monitor.maxPrice) : '')
      setInterval(monitor.source.checkIntervalMinutes)
      setIsActive(monitor.isActive)
    }
  }, [formKey, listLoading, listError, rows, isEdit, id, templateId])

  useEffect(() => {
    setFormError(null)
  }, [
    url,
    keywords,
    characteristics,
    characteristicsMin,
    locations,
    negativeKeywords,
    minPrice,
    maxPrice,
    interval,
    isActive,
    sourceKind,
  ])

  useEffect(() => {
    setCharacteristicsMin((prev) =>
      Math.min(Math.max(1, prev), Math.max(1, characteristics.length)),
    )
  }, [characteristics.length])

  const debouncedUrl = useDebouncedValue(url.trim(), 300)
  const suggestionsActive =
    typingUrl && sourceKind !== 'FEED' && debouncedUrl.length > 0

  useEffect(() => {
    const requestId = ++suggestRequestIdRef.current
    if (!suggestionsActive) {
      setSuggestions([])
      setSuggestHasMore(false)
      setSuggestNextOffset(null)
      setSuggestLoading(false)
      return
    }

    let cancelled = false
    setSuggestions([])
    setSuggestHasMore(false)
    setSuggestNextOffset(null)
    setSuggestLoading(true)

    const run = async () => {
      try {
        const q = debouncedUrl
        const page =
          isAdminMode && userId
            ? await triggerAdminSuggest({
                userId,
                q,
                offset: 0,
                limit: SUGGEST_PAGE_SIZE,
              }).unwrap()
            : await triggerSuggest({
                q,
                offset: 0,
                limit: SUGGEST_PAGE_SIZE,
              }).unwrap()
        if (cancelled || requestId !== suggestRequestIdRef.current) return
        setSuggestions(page.items)
        setSuggestHasMore(page.hasMore)
        setSuggestNextOffset(page.nextOffset)
      } catch {
        if (cancelled || requestId !== suggestRequestIdRef.current) return
        setSuggestions([])
        setSuggestHasMore(false)
        setSuggestNextOffset(null)
      } finally {
        if (!cancelled && requestId === suggestRequestIdRef.current) {
          setSuggestLoading(false)
        }
      }
    }

    void run()
    return () => {
      cancelled = true
    }
  }, [
    suggestionsActive,
    debouncedUrl,
    isAdminMode,
    userId,
    triggerSuggest,
    triggerAdminSuggest,
  ])

  const loadMoreSuggestions = async () => {
    const q = debouncedUrl
    if (
      !suggestionsActive ||
      suggestLoading ||
      !suggestHasMore ||
      suggestNextOffset == null
    ) {
      return
    }
    const requestId = suggestRequestIdRef.current
    setSuggestLoading(true)
    try {
      const page =
        isAdminMode && userId
          ? await triggerAdminSuggest({
              userId,
              q,
              offset: suggestNextOffset,
              limit: SUGGEST_PAGE_SIZE,
            }).unwrap()
          : await triggerSuggest({
              q,
              offset: suggestNextOffset,
              limit: SUGGEST_PAGE_SIZE,
            }).unwrap()
      if (requestId !== suggestRequestIdRef.current) return
      setSuggestions((prev) => {
        const seen = new Set(prev.map((item) => item.id))
        return [...prev, ...page.items.filter((item) => !seen.has(item.id))]
      })
      setSuggestHasMore(page.hasMore)
      setSuggestNextOffset(page.nextOffset)
    } catch {
      // Conserver la page courante.
    } finally {
      if (requestId === suggestRequestIdRef.current) {
        setSuggestLoading(false)
      }
    }
  }

  useEffect(() => {
    const el = suggestScrollRef.current
    if (!el) return
    setSuggestShowTop(el.scrollTop > 4)
    const distanceFromEnd = el.scrollHeight - (el.scrollTop + el.clientHeight)
    setSuggestShowBottom(
      el.scrollHeight > el.clientHeight && distanceFromEnd > 4,
    )
  }, [suggestions.length])

  const onSuggestScroll = () => {
    const el = suggestScrollRef.current
    if (!el) return
    setSuggestShowTop(el.scrollTop > 4)
    if (el.scrollHeight <= el.clientHeight) {
      setSuggestShowBottom(false)
      return
    }
    const distanceFromEnd = el.scrollHeight - (el.scrollTop + el.clientHeight)
    setSuggestShowBottom(distanceFromEnd > 4)
    if (distanceFromEnd <= el.clientHeight * 0.5) {
      void loadMoreSuggestions()
    }
  }

  const onPickSuggestion = (item: SourceSuggestion) => {
    suggestRequestIdRef.current += 1
    setTypingUrl(false)
    setSuggestions([])
    setSuggestHasMore(false)
    setSuggestNextOffset(null)
    setSuggestLoading(false)
    setUrl(item.url)
    setSourceKind(item.type)
    setSourceName(item.name)
    setSourceNameUrl(item.url)
  }

  const onPickType = (key: SourceType) => {
    const next = sourceKind === key ? null : key
    setSourceKind(next)
    setUrl((current) => {
      const value = current.trim()
      const isFeedUrl = value === FEED_URL || value === 'https://facebook.com/'
      if (next === 'FEED') return FEED_URL
      if (isFeedUrl) return ''
      return current
    })
  }

  const displayName =
    sourceName.trim().length > 0 &&
    sourceName.trim().toLowerCase() !== url.trim().toLowerCase()
      ? sourceName.trim()
      : ''
  const trimmedUrl = url.trim()
  const showSourceRow = trimmedUrl.length > 0 || Boolean(displayName)

  const onSave = async () => {
    setFormError(null)
    setTypingUrl(false)

    let min: number | undefined
    let max: number | undefined
    try {
      min = parsePrice(minPrice, 'Prix minimum')
      max = parsePrice(maxPrice, 'Prix maximum')
    } catch (err) {
      setFormError(getErrorMessage(err, 'Prix invalide.'))
      return
    }
    if (min != null && max != null && min > max) {
      setFormError('Le prix minimum doit être inférieur au prix maximum.')
      return
    }
    if (keywords.length === 0) {
      setFormError('Ajoutez au moins un mot dans « Cherche ».')
      return
    }
    if (characteristics.length === 0) {
      setFormError('Ajoutez au moins un mot dans « Caractéristiques ».')
      return
    }

    let raw = trimmedUrl
    if (!raw) {
      setFormError('URL FB obligatoire.')
      return
    }
    if (!/^https?:\/\//i.test(raw)) raw = `https://${raw}`
    if (!/facebook\.com/i.test(raw)) {
      setFormError('Seules les URL FB sont acceptées.')
      return
    }

    const base: CreateMonitorInput = {
      url: raw,
      keywords,
      characteristics,
      characteristicsMin,
      locations,
      negativeKeywords,
      checkIntervalMinutes: interval,
      minPrice: min ?? null,
      maxPrice: max ?? null,
      ...(sourceKind ? { type: sourceKind } : {}),
    }

    setSaving(true)
    try {
      if (isEdit && id) {
        const input: UpdateMonitorInput = { ...base, isActive }
        if (isAdminMode && userId) {
          await adminUpdateMonitor({ userId, id, input }).unwrap()
        } else {
          await updateMonitor({ id, input }).unwrap()
        }
      } else {
        if (isAdminMode && userId) {
          await adminCreateMonitor({ userId, input: base }).unwrap()
        } else {
          await createMonitor(base).unwrap()
        }
      }
      dispatch(
        pushToast({
          type: 'success',
          message: isEdit
            ? 'Surveillance mise à jour.'
            : 'Surveillance créée.',
        }),
      )
      navigate(backTo)
    } catch (err) {
      setFormError(getErrorMessage(err, 'Enregistrement impossible.'))
    } finally {
      setSaving(false)
    }
  }

  const onRetryList = () => {
    hydratedKeyRef.current = null
    setFormError(null)
    setHydrating(isEdit || Boolean(templateId))
    void refetchList()
  }

  const loading = (listLoading || hydrating) && !saving

  if (!loading && isEdit && !editingMonitor) {
    return (
      <div>
        <PageHeader
          title="Modifier la surveillance"
          subtitle="Ajustez vos critères et réglages."
          backTo={backTo}
        />
        <EmptyState
          icon={CircleAlert}
          title="Surveillance introuvable"
          subtitle={formError ?? 'Cette surveillance n’existe plus ou n’est pas accessible.'}
          action={
            <div className="flex gap-2">
              <Button variant="outline" onClick={onRetryList}>
                Réessayer
              </Button>
              <Button onClick={() => navigate(backTo)}>
                Retour aux surveillances
              </Button>
            </div>
          }
        />
      </div>
    )
  }

  return (
    <div>

      {formError && !(isEdit && !editingMonitor) ? (
        <div className="mb-4 flex items-start gap-2 rounded-xl bg-danger-soft px-3 py-2.5 text-sm text-danger">
          <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{formError}</span>
        </div>
      ) : null}

      {loading ? (
        <FormSkeleton />
      ) : (
        <div className="flex flex-col gap-4">
          <div className="divide-y divide-line rounded-2xl border border-line bg-white">
            <section className="p-4 sm:p-5">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <Globe className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-ink">Source</h2>
                <p className="mt-0.5 text-xs text-ink-secondary">
                  Page, groupe ou Marketplace à surveiller.
                </p>
              </div>
            </div>

            <div
              className="relative mt-4"
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) {
                  setTypingUrl(false)
                }
              }}
            >
              <TextField
                placeholder="Nom ou lien d'une page / d'un groupe"
                value={url}
                disabled={sourceKind === 'FEED'}
                onChange={(event) => {
                  const value = event.target.value
                  setTypingUrl(true)
                  setUrl(value)
                  if (value.trim() !== sourceNameUrl) setSourceName('')
                }}
                leadingIcon={<Search className="h-4 w-4" />}
              />

              {suggestionsActive && (suggestLoading || suggestions.length > 0) ? (
                <div className="absolute top-full right-0 left-0 z-30 mt-2 overflow-hidden rounded-xl border border-line bg-white shadow-xl">
                  {suggestLoading && suggestions.length === 0 ? (
                    <div className="flex items-center gap-2 px-3 py-3 text-xs text-ink-secondary">
                      <InlineSpinner className="h-3.5 w-3.5 text-primary" />
                      Recherche de sources…
                    </div>
                  ) : (
                    <div className="relative">
                      <div
                        ref={suggestScrollRef}
                        onScroll={onSuggestScroll}
                        className="no-scrollbar max-h-60 overflow-y-auto"
                      >
                        {suggestions.map((item) => {
                          const SuggestIcon =
                            item.type === 'GROUP'
                              ? Users
                              : item.type === 'PAGE'
                                ? Flag
                                : item.type === 'MARKETPLACE'
                                  ? Store
                                  : Globe
                          const shortUrl =
                            item.url.replace(
                              /^https?:\/\/(www\.)?facebook\.com/i,
                              '',
                            ) || '/'

                          return (
                            <button
                              key={item.id}
                              type="button"
                              onMouseDown={(event) => event.preventDefault()}
                              onClick={() => onPickSuggestion(item)}
                              className="flex w-full items-center gap-2.5 border-b border-line px-3 py-2.5 text-left transition-colors last:border-b-0 hover:bg-input"
                            >
                              <SuggestIcon className="h-4 w-4 shrink-0 text-primary" />
                              <div className="min-w-0 flex-1">
                                <MarqueeText
                                  text={item.name}
                                  className="text-sm font-semibold text-ink"
                                />
                                <p className="truncate text-[11px] text-ink-muted">
                                  {shortUrl}
                                </p>
                              </div>
                              <Badge tone="gray">
                                {SOURCE_LABELS[item.type] ?? item.type}
                              </Badge>
                            </button>
                          )
                        })}
                        {suggestLoading ? (
                          <div className="flex items-center justify-center gap-2 py-2.5 text-xs text-ink-secondary">
                            <InlineSpinner className="h-3.5 w-3.5 text-primary" />
                            Chargement…
                          </div>
                        ) : null}
                      </div>
                      {suggestShowTop ? (
                        <button
                          type="button"
                          aria-label="Remonter en haut de la liste"
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() =>
                            suggestScrollRef.current?.scrollTo({
                              top: 0,
                              behavior: 'smooth',
                            })
                          }
                          className="absolute inset-x-0 top-0 z-10 flex h-7 items-center justify-center bg-gradient-to-b from-white via-white/90 to-transparent text-ink-muted hover:text-ink"
                        >
                          <ChevronUp className="h-4 w-4" />
                        </button>
                      ) : null}
                      {showBottomChevron ? (
                        <button
                          type="button"
                          aria-label="Descendre en bas de la liste"
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => {
                            const el = suggestScrollRef.current
                            if (el) {
                              el.scrollTo({
                                top: el.scrollHeight,
                                behavior: 'smooth',
                              })
                            }
                          }}
                          className="absolute inset-x-0 bottom-0 z-10 flex h-7 items-center justify-center bg-gradient-to-t from-white via-white/90 to-transparent text-ink-muted hover:text-ink"
                        >
                          <ChevronDown className="h-4 w-4" />
                        </button>
                      ) : null}
                    </div>
                  )}
                </div>
              ) : null}
            </div>

            {showSourceRow ? (
              <div className="mt-3 flex items-center gap-2 rounded-xl bg-input px-3 py-2">
                <Globe className="h-4 w-4 shrink-0 text-primary" />
                <MarqueeText
                  text={displayName || 'Nom pas encore détecté'}
                  className="text-xs font-semibold text-ink"
                />
                {sourceKind ? (
                  <Badge tone="green">{SOURCE_LABELS[sourceKind]}</Badge>
                ) : null}
              </div>
            ) : null}

            <div className="mt-4">
              <p className="mb-1.5 text-sm font-semibold text-ink">
                Type de source
              </p>
              <SegmentedControl
                options={TYPE_OPTIONS}
                value={sourceKind ?? 'MARKETPLACE'}
                onChange={onPickType}
              />
              <p className="mt-1.5 text-xs text-ink-secondary">
                Cliquez à nouveau sur le type actif pour le désactiver.
              </p>
            </div>
          </section>

          <section className="p-4 sm:p-5">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <Tag className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-ink">Critères</h2>
                <p className="mt-0.5 text-xs text-ink-secondary">
                  Ce que doit contenir la publication.
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-4">
              <div>
                <p className="mb-1.5 text-sm font-semibold text-ink">Cherche</p>
                <TagInput
                  tags={keywords}
                  onAdd={(value) => setKeywords((prev) => [...prev, value])}
                  onRemove={(value) =>
                    setKeywords((prev) => prev.filter((tag) => tag !== value))
                  }
                  placeholder="Cherche (ex : trano, tsena)"
                />
              </div>

              <div>
                <div className="mb-1.5 flex flex-wrap items-center gap-3">
                  <p className="text-sm font-semibold text-ink">
                    Caractéristiques
                  </p>
                  {characteristics.length > 1 ? (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-ink-secondary">
                        Au moins
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={characteristicsMin <= 1}
                          onClick={() =>
                            setCharacteristicsMin((prev) =>
                              Math.max(1, prev - 1),
                            )
                          }
                          aria-label="Diminuer le nombre minimum"
                          className="flex h-7 w-7 items-center justify-center rounded-lg border border-line bg-white text-primary transition-colors hover:bg-input disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-5 text-center text-xs font-bold text-ink">
                          {characteristicsMin}
                        </span>
                        <button
                          type="button"
                          disabled={
                            characteristicsMin >= characteristics.length
                          }
                          onClick={() =>
                            setCharacteristicsMin((prev) =>
                              Math.min(characteristics.length, prev + 1),
                            )
                          }
                          aria-label="Augmenter le nombre minimum"
                          className="flex h-7 w-7 items-center justify-center rounded-lg border border-line bg-white text-primary transition-colors hover:bg-input disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <span className="text-xs text-ink-secondary">
                        mot{characteristicsMin > 1 ? 's' : ''} à trouver
                      </span>
                    </div>
                  ) : null}
                </div>
                <TagInput
                  tags={characteristics}
                  onAdd={(value) =>
                    setCharacteristics((prev) => [...prev, value])
                  }
                  onRemove={(value) =>
                    setCharacteristics((prev) =>
                      prev.filter((tag) => tag !== value),
                    )
                  }
                  placeholder="Caractéristiques (ex : bord de route)"
                />
              </div>

              <div>
                <p className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-ink">
                  <MapPin className="h-3.5 w-3.5 text-ink-muted" />
                  Lieu
                </p>
                <TagInput
                  tags={locations}
                  onAdd={(value) => setLocations((prev) => [...prev, value])}
                  onRemove={(value) =>
                    setLocations((prev) => prev.filter((tag) => tag !== value))
                  }
                  placeholder="Lieu (facultatif)"
                />
              </div>
            </div>
          </section>

          <section className="p-4 sm:p-5">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <Wallet className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-ink">
                  Exclusions et prix
                </h2>
                <p className="mt-0.5 text-xs text-ink-secondary">
                  Mots à ignorer et fourchette de prix (facultatif).
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-4">
              <div>
                <p className="mb-1.5 text-sm font-semibold text-ink">
                  Mots-clés à exclure
                </p>
                <p className="mb-2 text-xs text-ink-secondary">
                  Si l’un de ces mots est présent, la publication est ignorée.
                </p>
                <TagInput
                  tags={negativeKeywords}
                  tone="red"
                  onAdd={(value) =>
                    setNegativeKeywords((prev) => [...prev, value])
                  }
                  onRemove={(value) =>
                    setNegativeKeywords((prev) =>
                      prev.filter((tag) => tag !== value),
                    )
                  }
                  placeholder="Mots-clés à exclure"
                />
              </div>

              <div>
                <p className="text-sm font-semibold text-ink">
                  Fourchette de prix
                </p>
                <p className="mt-1 mb-2 text-xs text-ink-secondary">
                  Facultatif. Si une fourchette est définie, le prix doit être
                  présent dans la publication.
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <TextField
                    placeholder="Prix min (Ar)"
                    inputMode="decimal"
                    value={minPrice}
                    onChange={(event) => setMinPrice(event.target.value)}
                  />
                  <TextField
                    placeholder="Prix max (Ar)"
                    inputMode="decimal"
                    value={maxPrice}
                    onChange={(event) => setMaxPrice(event.target.value)}
                  />
                </div>
              </div>
            </div>
          </section>

          <section className="p-4 sm:p-5">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                <Users className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-ink">Réglages</h2>
                <p className="mt-0.5 text-xs text-ink-secondary">
                  Intervalle et état de la surveillance.
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-4">
              <div>
                <p className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-ink">
                  <Clock className="h-3.5 w-3.5 text-ink-muted" />
                  Fréquence de vérification
                </p>
                <SegmentedControl<number>
                  options={INTERVALS.map((value) => ({
                    key: value,
                    label: `${value} min`,
                  }))}
                  value={interval}
                  onChange={setInterval}
                />
              </div>

              {isEdit ? (
                <div className="flex items-center justify-between gap-4 rounded-xl border border-line bg-input/60 p-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink">
                      Surveillance active
                    </p>
                    <p className="mt-0.5 text-xs text-ink-secondary">
                      Désactivez pour mettre en pause sans supprimer.
                    </p>
                  </div>
                  <Switch
                    checked={isActive}
                    onChange={setIsActive}
                    label="Surveillance active"
                  />
                </div>
              ) : null}
            </div>
          </section>
          </div>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              variant="outline"
              onClick={() => navigate(backTo)}
              disabled={saving}
            >
              Annuler
            </Button>
            <Button
              onClick={() => void onSave()}
              loading={saving}
              icon={<Save className="h-4 w-4" />}
            >
              Enregistrer
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
