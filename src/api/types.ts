export type SourceType = 'FEED' | 'MARKETPLACE' | 'GROUP' | 'PAGE'

export type SourceStatus = 'ACTIVE' | 'PAUSED' | 'ERROR'

export type AuthUser = {
  id: string
  email: string
  apiKey: string
  role: string
  subscriptionStatus: string
  pushToken: string | null
  createdAt: string
}

export type Profile = {
  id: string
  email: string
  role: string
  subscriptionStatus: string
  subscriptionExpiresAt: string | null
  pushToken: string | null
  aiEnabled: boolean
  createdAt: string
  _count: { monitors: number; notifications: number }
}

export type AdminSubscriptionRequest = {
  id: string
  days: number
  paymentReference: string
  senderPhone: string
  createdAt: string
}

export type AdminSubscription = {
  id: string
  email: string
  role: string
  subscriptionStatus: string
  subscriptionExpiresAt: string | null
  subscriptionDays: number | null
  aiEnabled: boolean
  monitorCount: number
  createdAt: string
  pendingRequest: AdminSubscriptionRequest | null
}

export type SubscriptionRequest = {
  id: string
  days: number
  paymentReference: string
  senderPhone: string
  createdAt: string
}

export type AlertItem = {
  id: string
  detectedAt: string
  confidence: number | null
  sourceLabel: string | null
  favorited: boolean
  post: {
    id: string
    title: string | null
    imageUrl: string | null
    url: string | null
    author: string | null
    phone: string | null
    publishedAt: string | null
    aiSummary: string | null
    extractedPrice: number | null
    text: string
  }
  monitor: {
    id: string
    keywords: string[]
    negativeKeywords: string[]
    minPrice: number | null
    maxPrice: number | null
  }
  source: {
    id: string
    type: SourceType
    url: string
    name: string | null
  }
}

export type AlertList = {
  aiEnabled: boolean
  items: AlertItem[]
  hasMore: boolean
  nextCursor: string | null
}

export type NewsItem = {
  id: string
  title: string | null
  imageUrl: string | null
  url: string | null
  author: string | null
  publishedAt: string | null
  createdAt: string
  extractedPrice: number | null
  aiSummary: string | null
  rawContent: string
  sourceLabel: string | null
  favorited: boolean
  source: {
    id: string
    type: SourceType
    url: string
    name: string | null
  }
}

export type NewsList = {
  items: NewsItem[]
  hasMore: boolean
  nextCursor: string | null
}

export type PostList = {
  items: NewsItem[]
  total: number
  page: number
  pages: number
}

export type SourceInfo = {
  id: string
  url: string
  type: SourceType
  name: string | null
  status: SourceStatus
  checkIntervalMinutes: number
  lastScrapedAt: string | null
}

export type SourceSuggestion = {
  id: string
  url: string
  type: SourceType
  name: string
}

export type SourceSuggestionPage = {
  items: SourceSuggestion[]
  hasMore: boolean
  nextOffset: number | null
}

export type Monitor = {
  id: string
  userId: string
  sourceId: string
  keywords: string[]
  characteristics: string[]
  characteristicsMin: number
  locations: string[]
  negativeKeywords: string[]
  minPrice: number | null
  maxPrice: number | null
  isActive: boolean
  isTemplate: boolean
  createdAt: string
  updatedAt: string
  source: SourceInfo
  matchedCount: number
}

export type CreateMonitorInput = {
  url: string
  type?: SourceType
  keywords?: string[]
  characteristics?: string[]
  characteristicsMin?: number
  locations?: string[]
  negativeKeywords?: string[]
  minPrice?: number | null
  maxPrice?: number | null
  checkIntervalMinutes?: number
}

export type UpdateMonitorInput = {
  url?: string
  type?: SourceType
  keywords?: string[]
  characteristics?: string[]
  characteristicsMin?: number
  locations?: string[]
  negativeKeywords?: string[]
  minPrice?: number | null
  maxPrice?: number | null
  isActive?: boolean
  checkIntervalMinutes?: number
}

export type AdminSourceMonitor = {
  id: string
  userId: string
  keywords: string[]
  negativeKeywords: string[]
  minPrice: number | null
  maxPrice: number | null
  isActive: boolean
  isTemplate: boolean
  createdAt: string
  updatedAt: string
  user: { id: string; email: string; role: string }
}

export type AdminSourceOverview = {
  id: string
  url: string
  type: SourceType
  name: string | null
  status: SourceStatus
  checkIntervalMinutes: number
  lastScrapedAt: string | null
  createdAt: string
  updatedAt: string
  userCount: number
  monitors: AdminSourceMonitor[]
}
