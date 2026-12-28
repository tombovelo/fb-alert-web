import { createApi } from '@reduxjs/toolkit/query/react'
import { baseQuery } from './client'
import type {
  AdminSourceOverview,
  AdminSubscription,
  AlertItem,
  AlertList,
  AuthUser,
  CreateMonitorInput,
  Monitor,
  NewsList,
  PostList,
  Profile,
  SourceSuggestion,
  SourceSuggestionPage,
  SourceType,
  SubscriptionRequest,
  UpdateMonitorInput,
} from './types'

type QueryParams = Record<string, string | number | boolean | undefined>

function buildQuery(params: QueryParams): string {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') {
      search.set(key, String(value))
    }
  }
  const query = search.toString()
  return query ? `?${query}` : ''
}

function normalizeSuggestionPage(
  page: SourceSuggestionPage | SourceSuggestion[],
): SourceSuggestionPage {
  if (Array.isArray(page)) {
    return { items: page, hasMore: false, nextOffset: null }
  }
  return {
    items: page.items ?? [],
    hasMore: page.hasMore === true,
    nextOffset: page.nextOffset ?? null,
  }
}

export type AlertsQuery = {
  page?: number
  limit?: number
  cursor?: string
  from?: string
  monitorId?: string
  sourceId?: string
  sourceType?: SourceType
  q?: string
  unique?: boolean
}

export type PostsQuery = {
  page?: number
  limit?: number
  cursor?: string
  from?: string
  q?: string
}

export type FavoritesQuery = {
  page?: number
  limit?: number
}

export const api = createApi({
  reducerPath: 'api',
  baseQuery,
  tagTypes: [
    'Profile',
    'Alerts',
    'Alert',
    'News',
    'Favorites',
    'Monitors',
    'PaymentPhone',
    'AdminPaymentPhone',
    'SubscriptionRequest',
    'AdminSubscriptions',
  ],
  endpoints: (builder) => ({
    login: builder.mutation<AuthUser, { email: string; password: string }>({
      query: (body) => ({ url: '/auth/login', method: 'POST', body }),
    }),
    register: builder.mutation<AuthUser, { email: string; password: string }>({
      query: (body) => ({ url: '/auth/register', method: 'POST', body }),
    }),
    getProfile: builder.query<Profile, void>({
      query: () => '/user',
      providesTags: ['Profile'],
    }),
    setAiEnabled: builder.mutation<{ id: string; aiEnabled: boolean }, boolean>({
      query: (enabled) => ({
        url: '/user/ai-enabled',
        method: 'POST',
        body: { enabled },
      }),
      invalidatesTags: ['Profile'],
    }),

    listAlerts: builder.query<AlertList, AlertsQuery | void>({
      query: (query) => `/alertes${buildQuery({ ...(query ?? {}) })}`,
      providesTags: ['Alerts'],
    }),
    getAlert: builder.query<AlertItem, string>({
      query: (id) => `/alertes/${encodeURIComponent(id)}`,
      providesTags: ['Alert'],
    }),
    toggleFavorite: builder.mutation<
      { postId: string; favorited: boolean },
      string
    >({
      query: (postId) => ({
        url: `/favorites/${encodeURIComponent(postId)}`,
        method: 'POST',
      }),
      invalidatesTags: ['Alerts', 'Alert', 'News', 'Favorites'],
    }),

    listPosts: builder.query<NewsList, PostsQuery | void>({
      query: (query) => `/posts${buildQuery({ ...(query ?? {}) })}`,
      providesTags: ['News'],
    }),
    listFavorites: builder.query<PostList, FavoritesQuery | void>({
      query: (query) => `/favorites${buildQuery({ ...(query ?? {}) })}`,
      providesTags: ['Favorites'],
    }),

    listMonitors: builder.query<Monitor[], void>({
      query: () => '/monitors',
      providesTags: ['Monitors'],
    }),
    createMonitor: builder.mutation<Monitor, CreateMonitorInput>({
      query: (body) => ({ url: '/monitors', method: 'POST', body }),
      invalidatesTags: ['Monitors', 'Profile'],
    }),
    updateMonitor: builder.mutation<
      Monitor,
      { id: string; input: UpdateMonitorInput }
    >({
      query: ({ id, input }) => ({
        url: `/monitors/${encodeURIComponent(id)}`,
        method: 'PATCH',
        body: input,
      }),
      invalidatesTags: ['Monitors'],
    }),
    setMonitorTemplate: builder.mutation<
      { id: string; isTemplate: boolean },
      { id: string; isTemplate: boolean }
    >({
      query: ({ id, isTemplate }) => ({
        url: `/monitors/${encodeURIComponent(id)}/template`,
        method: 'PATCH',
        body: { isTemplate },
      }),
      invalidatesTags: ['Monitors'],
    }),
    reactivateMonitor: builder.mutation<Monitor, string>({
      query: (id) => ({
        url: `/monitors/${encodeURIComponent(id)}/reactivate`,
        method: 'POST',
      }),
      invalidatesTags: ['Monitors'],
    }),
    deleteMonitor: builder.mutation<{ deleted: boolean; id: string }, string>({
      query: (id) => ({
        url: `/monitors/${encodeURIComponent(id)}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Monitors', 'Profile'],
    }),

    suggestSources: builder.query<
      SourceSuggestionPage,
      { q: string; offset?: number; limit?: number }
    >({
      query: ({ q, offset = 0, limit = 5 }) => ({
        url: `/monitors/sources/suggest${buildQuery({ q, offset, limit })}`,
      }),
      transformResponse: (response: SourceSuggestionPage | SourceSuggestion[]) =>
        normalizeSuggestionPage(response),
    }),
    adminSuggestSources: builder.query<
      SourceSuggestionPage,
      { userId: string; q: string; offset?: number; limit?: number }
    >({
      query: ({ userId, q, offset = 0, limit = 5 }) => ({
        url: `/monitors/admin/users/${encodeURIComponent(userId)}/sources/suggest${buildQuery({ q, offset, limit })}`,
      }),
      transformResponse: (response: SourceSuggestionPage | SourceSuggestion[]) =>
        normalizeSuggestionPage(response),
    }),

    adminOverview: builder.query<AdminSourceOverview[], void>({
      query: () => '/monitors/admin/overview',
      providesTags: ['Monitors'],
    }),
    adminListUserMonitors: builder.query<Monitor[], string>({
      query: (userId) => `/monitors/admin/users/${encodeURIComponent(userId)}`,
      providesTags: ['Monitors'],
    }),
    adminCreateUserMonitor: builder.mutation<
      Monitor,
      { userId: string; input: CreateMonitorInput }
    >({
      query: ({ userId, input }) => ({
        url: `/monitors/admin/users/${encodeURIComponent(userId)}`,
        method: 'POST',
        body: input,
      }),
      invalidatesTags: ['Monitors', 'Profile'],
    }),
    adminUpdateUserMonitor: builder.mutation<
      Monitor,
      { userId: string; id: string; input: UpdateMonitorInput }
    >({
      query: ({ userId, id, input }) => ({
        url: `/monitors/admin/users/${encodeURIComponent(userId)}/${encodeURIComponent(id)}`,
        method: 'PATCH',
        body: input,
      }),
      invalidatesTags: ['Monitors'],
    }),
    adminSetUserMonitorTemplate: builder.mutation<
      { id: string; isTemplate: boolean },
      { userId: string; id: string; isTemplate: boolean }
    >({
      query: ({ userId, id, isTemplate }) => ({
        url: `/monitors/admin/users/${encodeURIComponent(userId)}/${encodeURIComponent(id)}/template`,
        method: 'PATCH',
        body: { isTemplate },
      }),
      invalidatesTags: ['Monitors'],
    }),
    adminReactivateUserMonitor: builder.mutation<
      Monitor,
      { userId: string; id: string }
    >({
      query: ({ userId, id }) => ({
        url: `/monitors/admin/users/${encodeURIComponent(userId)}/${encodeURIComponent(id)}/reactivate`,
        method: 'POST',
      }),
      invalidatesTags: ['Monitors'],
    }),
    adminDeleteUserMonitor: builder.mutation<
      { deleted: boolean; id: string },
      { userId: string; id: string }
    >({
      query: ({ userId, id }) => ({
        url: `/monitors/admin/users/${encodeURIComponent(userId)}/${encodeURIComponent(id)}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Monitors', 'Profile'],
    }),

    getPaymentPhone: builder.query<{ phone: string | null }, void>({
      query: () => '/user/payment-phone',
      providesTags: ['PaymentPhone'],
    }),
    mySubscriptionRequest: builder.query<
      { request: SubscriptionRequest | null },
      void
    >({
      query: () => '/user/subscription-requests/mine',
      providesTags: ['SubscriptionRequest'],
    }),
    submitSubscriptionRequest: builder.mutation<
      SubscriptionRequest,
      { days: number; paymentReference: string; senderPhone: string }
    >({
      query: (body) => ({
        url: '/user/subscription-requests',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['SubscriptionRequest', 'Profile'],
    }),

    adminSubscriptions: builder.query<AdminSubscription[], void>({
      query: () => '/user/admin/subscriptions',
      providesTags: ['AdminSubscriptions'],
    }),
    adminUpdateSubscription: builder.mutation<
      AdminSubscription,
      { id: string; subscriptionStatus: string; durationDays?: number }
    >({
      query: ({ id, subscriptionStatus, durationDays }) => ({
        url: `/user/admin/subscriptions/${encodeURIComponent(id)}`,
        method: 'PATCH',
        body: { subscriptionStatus, durationDays },
      }),
      invalidatesTags: ['AdminSubscriptions', 'Profile'],
    }),
    adminUpdateRole: builder.mutation<
      { id: string; email: string; role: string },
      { id: string; role: 'ADMIN' | 'USER' }
    >({
      query: ({ id, role }) => ({
        url: `/user/admin/roles/${encodeURIComponent(id)}`,
        method: 'PATCH',
        body: { role },
      }),
      invalidatesTags: ['AdminSubscriptions', 'Profile'],
    }),
    adminDeleteUser: builder.mutation<{ deleted: boolean; id: string }, string>({
      query: (id) => ({
        url: `/user/admin/users/${encodeURIComponent(id)}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['AdminSubscriptions'],
    }),
    adminGetPaymentPhone: builder.query<{ phone: string | null }, void>({
      query: () => '/user/admin/payment-phone',
      providesTags: ['AdminPaymentPhone'],
    }),
    adminSetPaymentPhone: builder.mutation<{ phone: string }, string>({
      query: (phone) => ({
        url: '/user/admin/payment-phone',
        method: 'PATCH',
        body: { phone },
      }),
      invalidatesTags: ['AdminPaymentPhone', 'PaymentPhone'],
    }),
    adminRejectSubscriptionRequest: builder.mutation<
      { rejected: boolean; id: string },
      string
    >({
      query: (id) => ({
        url: `/user/admin/subscription-requests/${encodeURIComponent(id)}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['AdminSubscriptions', 'Profile'],
    }),
  }),
})

export const {
  useLoginMutation,
  useRegisterMutation,
  useGetProfileQuery,
  useLazyGetProfileQuery,
  useSetAiEnabledMutation,
  useListAlertsQuery,
  useLazyListAlertsQuery,
  useGetAlertQuery,
  useToggleFavoriteMutation,
  useListPostsQuery,
  useLazyListPostsQuery,
  useListFavoritesQuery,
  useLazyListFavoritesQuery,
  useListMonitorsQuery,
  useLazyListMonitorsQuery,
  useCreateMonitorMutation,
  useUpdateMonitorMutation,
  useSetMonitorTemplateMutation,
  useReactivateMonitorMutation,
  useDeleteMonitorMutation,
  useSuggestSourcesQuery,
  useLazySuggestSourcesQuery,
  useAdminSuggestSourcesQuery,
  useLazyAdminSuggestSourcesQuery,
  useAdminOverviewQuery,
  useAdminListUserMonitorsQuery,
  useLazyAdminListUserMonitorsQuery,
  useAdminCreateUserMonitorMutation,
  useAdminUpdateUserMonitorMutation,
  useAdminSetUserMonitorTemplateMutation,
  useAdminReactivateUserMonitorMutation,
  useAdminDeleteUserMonitorMutation,
  useGetPaymentPhoneQuery,
  useMySubscriptionRequestQuery,
  useSubmitSubscriptionRequestMutation,
  useAdminSubscriptionsQuery,
  useLazyAdminSubscriptionsQuery,
  useAdminUpdateSubscriptionMutation,
  useAdminUpdateRoleMutation,
  useAdminDeleteUserMutation,
  useAdminGetPaymentPhoneQuery,
  useAdminSetPaymentPhoneMutation,
  useAdminRejectSubscriptionRequestMutation,
} = api
