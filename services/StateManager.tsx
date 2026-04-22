/**
 * StateManager
 *
 * Application state coordination using React Context + useReducer.
 * Manages camera status, recognition toggle, current results, and errors.
 *
 * Requirements: 6.1, 6.2, 6.4, 6.5
 */

import React, { createContext, useContext, useReducer } from 'react';
import type { RecognitionResult } from './RecognitionAPIClient';

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------

export interface AppState {
  cameraStatus: 'initializing' | 'active' | 'stopped' | 'error';
  recognitionEnabled: boolean;
  currentResults: RecognitionResult | null;
  lastError: string | null;
}

const initialState: AppState = {
  cameraStatus: 'initializing',
  recognitionEnabled: true,
  currentResults: null,
  lastError: null,
};

// ---------------------------------------------------------------------------
// Actions
// ---------------------------------------------------------------------------

export type AppAction =
  | { type: 'SET_CAMERA_STATUS'; payload: AppState['cameraStatus'] }
  | { type: 'SET_RECOGNITION_ENABLED'; payload: boolean }
  | { type: 'SET_RESULTS'; payload: RecognitionResult | null }
  | { type: 'SET_ERROR'; payload: string }
  | { type: 'CLEAR_ERROR' };

// ---------------------------------------------------------------------------
// Reducer
// ---------------------------------------------------------------------------

export function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_CAMERA_STATUS':
      return { ...state, cameraStatus: action.payload };
    case 'SET_RECOGNITION_ENABLED':
      return { ...state, recognitionEnabled: action.payload };
    case 'SET_RESULTS':
      return { ...state, currentResults: action.payload };
    case 'SET_ERROR':
      return { ...state, lastError: action.payload, cameraStatus: 'error' };
    case 'CLEAR_ERROR':
      return { ...state, lastError: null };
    default:
      return state;
  }
}

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------

interface AppStateContextValue {
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
}

const AppStateContext = createContext<AppStateContextValue | undefined>(undefined);

// ---------------------------------------------------------------------------
// Provider
// ---------------------------------------------------------------------------

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, initialState);
  return (
    <AppStateContext.Provider value={{ state, dispatch }}>
      {children}
    </AppStateContext.Provider>
  );
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

export function useAppState(): AppStateContextValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) {
    throw new Error('useAppState must be used within an AppStateProvider');
  }
  return ctx;
}
