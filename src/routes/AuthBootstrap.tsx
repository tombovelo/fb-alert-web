import { useEffect } from 'react'
import { useGetProfileQuery } from '../api/api'
import { isUnauthorizedError } from '../api/client'
import { useAppDispatch, useAppSelector } from '../app/hooks'
import {
  logout,
  setFallbackProfile,
  setProfile,
} from '../features/authSlice'
import { api } from '../api/api'

export function AuthBootstrap() {
  const dispatch = useAppDispatch()
  const { apiKey, email, status } = useAppSelector((state) => state.auth)

  const { data, error, isSuccess, isError, isFetching } = useGetProfileQuery(
    undefined,
    {
      skip: !apiKey || status !== 'loading',
      refetchOnMountOrArgChange: true,
    },
  )

  useEffect(() => {
    if (status !== 'loading') return
    if (!apiKey) {
      dispatch(logout())
      return
    }
    if (isFetching) return
    if (isSuccess && data) {
      dispatch(setProfile(data))
      return
    }
    if (isError) {
      if (isUnauthorizedError(error)) {
        dispatch(api.util.resetApiState())
        dispatch(logout())
      } else {
        dispatch(setFallbackProfile(email))
      }
    }
  }, [
    apiKey,
    email,
    status,
    isSuccess,
    isError,
    isFetching,
    data,
    error,
    dispatch,
  ])

  return null
}
