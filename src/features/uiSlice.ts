import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

export type ToastType = 'success' | 'error' | 'info'

export type Toast = {
  id: string
  type: ToastType
  message: string
}

type UiState = {
  toasts: Toast[]
}

const initialState: UiState = {
  toasts: [],
}

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    pushToast: {
      reducer(state, action: PayloadAction<Toast>) {
        state.toasts.push(action.payload)
        if (state.toasts.length > 4) {
          state.toasts = state.toasts.slice(-4)
        }
      },
      prepare(payload: { type: ToastType; message: string }) {
        return {
          payload: {
            id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
            ...payload,
          },
        }
      },
    },
    removeToast(state, action: PayloadAction<string>) {
      state.toasts = state.toasts.filter((toast) => toast.id !== action.payload)
    },
  },
})

export const { pushToast, removeToast } = uiSlice.actions

export default uiSlice.reducer
