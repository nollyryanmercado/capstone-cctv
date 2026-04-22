/**
 * StateManager Tests
 *
 * Tests for reducer logic and recognition enable/disable toggle.
 * Requirements: 6.1, 6.2, 6.4, 6.5
 */

import React from 'react';
import { renderHook, act } from '@testing-library/react-native';
import { appReducer, AppStateProvider, useAppState } from './StateManager';
import type { AppState, AppAction } from './StateManager';

// ---------------------------------------------------------------------------
// Reducer unit tests
// ---------------------------------------------------------------------------

const baseState: AppState = {
  cameraStatus: 'initializing',
  recognitionEnabled: true,
  currentResults: null,
  lastError: null,
};

describe('appReducer', () => {
  it('SET_CAMERA_STATUS transitions to active', () => {
    const next = appReducer(baseState, { type: 'SET_CAMERA_STATUS', payload: 'active' });
    expect(next.cameraStatus).toBe('active');
  });

  it('SET_CAMERA_STATUS transitions to stopped', () => {
    const next = appReducer({ ...baseState, cameraStatus: 'active' }, { type: 'SET_CAMERA_STATUS', payload: 'stopped' });
    expect(next.cameraStatus).toBe('stopped');
  });

  it('SET_ERROR sets error message and cameraStatus to error', () => {
    const next = appReducer(baseState, { type: 'SET_ERROR', payload: 'camera failed' });
    expect(next.cameraStatus).toBe('error');
    expect(next.lastError).toBe('camera failed');
  });

  it('CLEAR_ERROR clears the error message', () => {
    const errState: AppState = { ...baseState, cameraStatus: 'error', lastError: 'oops' };
    const next = appReducer(errState, { type: 'CLEAR_ERROR' });
    expect(next.lastError).toBeNull();
  });

  it('SET_RECOGNITION_ENABLED disables recognition', () => {
    const next = appReducer(baseState, { type: 'SET_RECOGNITION_ENABLED', payload: false });
    expect(next.recognitionEnabled).toBe(false);
  });

  it('SET_RECOGNITION_ENABLED re-enables recognition', () => {
    const disabledState: AppState = { ...baseState, recognitionEnabled: false };
    const next = appReducer(disabledState, { type: 'SET_RECOGNITION_ENABLED', payload: true });
    expect(next.recognitionEnabled).toBe(true);
  });

  it('SET_RESULTS stores recognition results', () => {
    const result = { faces: [], processingTimeMs: 50, faceCount: 0, timestamp: 1000 };
    const next = appReducer(baseState, { type: 'SET_RESULTS', payload: result });
    expect(next.currentResults).toEqual(result);
  });

  it('SET_RESULTS with null clears results', () => {
    const withResults: AppState = {
      ...baseState,
      currentResults: { faces: [], processingTimeMs: 50, faceCount: 0, timestamp: 1000 },
    };
    const next = appReducer(withResults, { type: 'SET_RESULTS', payload: null });
    expect(next.currentResults).toBeNull();
  });

  it('does not mutate state', () => {
    const frozen = Object.freeze({ ...baseState });
    expect(() =>
      appReducer(frozen, { type: 'SET_CAMERA_STATUS', payload: 'active' })
    ).not.toThrow();
  });
});

// ---------------------------------------------------------------------------
// useAppState hook tests
// ---------------------------------------------------------------------------

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <AppStateProvider>{children}</AppStateProvider>
);

describe('useAppState', () => {
  it('provides initial state', () => {
    const { result } = renderHook(() => useAppState(), { wrapper });
    expect(result.current.state.cameraStatus).toBe('initializing');
    expect(result.current.state.recognitionEnabled).toBe(true);
    expect(result.current.state.currentResults).toBeNull();
    expect(result.current.state.lastError).toBeNull();
  });

  it('dispatches SET_CAMERA_STATUS', () => {
    const { result } = renderHook(() => useAppState(), { wrapper });
    act(() => {
      result.current.dispatch({ type: 'SET_CAMERA_STATUS', payload: 'active' });
    });
    expect(result.current.state.cameraStatus).toBe('active');
  });

  it('toggles recognition off then on', () => {
    const { result } = renderHook(() => useAppState(), { wrapper });
    act(() => {
      result.current.dispatch({ type: 'SET_RECOGNITION_ENABLED', payload: false });
    });
    expect(result.current.state.recognitionEnabled).toBe(false);

    act(() => {
      result.current.dispatch({ type: 'SET_RECOGNITION_ENABLED', payload: true });
    });
    expect(result.current.state.recognitionEnabled).toBe(true);
  });

});
