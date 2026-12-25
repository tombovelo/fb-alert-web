import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'

type TabCountsContextValue = {
  alertsCount: number
  newsCount: number
  favoritesCount: number
  monitorsCount: number
  usersCount: number
  setAlertsCount: (count: number) => void
  setNewsCount: (count: number) => void
  setFavoritesCount: (count: number) => void
  setMonitorsCount: (count: number) => void
  setUsersCount: (count: number) => void
}

const TabCountsContext = createContext<TabCountsContextValue | null>(null)

export function TabCountsProvider({ children }: { children: ReactNode }) {
  const [alertsCount, setAlertsCount] = useState(0)
  const [newsCount, setNewsCount] = useState(0)
  const [favoritesCount, setFavoritesCount] = useState(0)
  const [monitorsCount, setMonitorsCount] = useState(0)
  const [usersCount, setUsersCount] = useState(0)

  const value = useMemo(
    () => ({
      alertsCount,
      newsCount,
      favoritesCount,
      monitorsCount,
      usersCount,
      setAlertsCount,
      setNewsCount,
      setFavoritesCount,
      setMonitorsCount,
      setUsersCount,
    }),
    [alertsCount, newsCount, favoritesCount, monitorsCount, usersCount],
  )

  return (
    <TabCountsContext.Provider value={value}>
      {children}
    </TabCountsContext.Provider>
  )
}

export function useTabCounts() {
  const context = useContext(TabCountsContext)
  if (!context) {
    throw new Error('useTabCounts doit être utilisé dans TabCountsProvider.')
  }
  return context
}
