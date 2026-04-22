import { useEffect, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';

/**
 * useAppLifecycle
 *
 * Detects app background/foreground transitions and calls the provided callbacks.
 *
 * Requirements: 6.1, 6.2
 */
export function useAppLifecycle(
  onBackground: () => void,
  onForeground: () => void
): void {
  const appState = useRef<AppStateStatus>(AppState.currentState);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      const current = appState.current;

      if (current === 'active' && nextState.match(/inactive|background/)) {
        onBackground();
      } else if (current.match(/inactive|background/) && nextState === 'active') {
        onForeground();
      }

      appState.current = nextState;
    });

    return () => subscription.remove();
  }, [onBackground, onForeground]);
}
