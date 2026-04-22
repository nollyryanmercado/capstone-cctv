/**
 * RecognitionDisplayComponent
 *
 * Renders an absolute-positioned overlay on top of the camera preview,
 * drawing bounding boxes and identity labels for each detected face.
 *
 * Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 9.4
 */

import React, {
  useState,
  useImperativeHandle,
  forwardRef,
  useCallback,
} from 'react';
import { View, Text, StyleSheet } from 'react-native';
import type { RecognitionResult, DetectedFace } from '../services/RecognitionAPIClient';

// ---------------------------------------------------------------------------
// Public handle exposed via ref
// ---------------------------------------------------------------------------

export interface RecognitionDisplayHandle {
  /** Refresh the overlay with new recognition results (Requirement 4.1, 4.5) */
  updateResults(results: RecognitionResult): void;
  /** Remove all face overlays (Requirement 4.5) */
  clearResults(): void;
}

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

export interface RecognitionDisplayProps {
  /** Current recognition results; null means nothing to display */
  results?: RecognitionResult | null;
  /** Width of the container (camera preview) in pixels */
  containerWidth: number;
  /** Height of the container (camera preview) in pixels */
  containerHeight: number;
}

// ---------------------------------------------------------------------------
// Coordinate transformation helpers
// ---------------------------------------------------------------------------

/**
 * Transform a normalized FaceLocation (0-1) to absolute pixel coordinates.
 * Requirement 9.4 – API returns normalized coordinates; we convert to screen pixels.
 */
function toPixelCoords(
  face: DetectedFace,
  containerWidth: number,
  containerHeight: number
): { x: number; y: number; width: number; height: number } {
  const { top, right, bottom, left } = face.location;
  const x = left * containerWidth;
  const y = top * containerHeight;
  const width = (right - left) * containerWidth;
  const height = (bottom - top) * containerHeight;
  return { x, y, width, height };
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

/**
 * RecognitionDisplayComponent
 *
 * Usage with ref:
 *   const ref = useRef<RecognitionDisplayHandle>(null);
 *   ref.current?.updateResults(result);
 *   ref.current?.clearResults();
 *
 * Usage with props:
 *   <RecognitionDisplayComponent results={result} containerWidth={w} containerHeight={h} />
 */
const RecognitionDisplayComponent = forwardRef<
  RecognitionDisplayHandle,
  RecognitionDisplayProps
>(({ results: propResults = null, containerWidth, containerHeight }, ref) => {
  // Internal state allows imperative updates via ref as well as prop-driven updates
  const [internalResults, setInternalResults] = useState<RecognitionResult | null>(
    propResults
  );

  // Keep internal state in sync when props change
  React.useEffect(() => {
    setInternalResults(propResults ?? null);
  }, [propResults]);

  // Requirement 4.1, 4.5 – imperative API via ref
  const updateResults = useCallback((results: RecognitionResult) => {
    setInternalResults(results);
  }, []);

  const clearResults = useCallback(() => {
    setInternalResults(null);
  }, []);

  useImperativeHandle(ref, () => ({ updateResults, clearResults }), [
    updateResults,
    clearResults,
  ]);

  // Requirement 4.1 – handle null / empty results gracefully
  const faces = internalResults?.faces ?? [];

  if (faces.length === 0) {
    return null;
  }

  return (
    <View
      style={styles.overlay}
      pointerEvents="none"
      testID="recognition-overlay"
    >
      {faces.map((face, index) => {
        const { x, y, width, height } = toPixelCoords(
          face,
          containerWidth,
          containerHeight
        );

        // Requirement 4.2 – green for recognized, yellow for unknown
        const borderColor = face.recognized ? '#00FF00' : '#FFFF00';
        const label = face.recognized && face.identity ? face.identity : 'Unknown';

        return (
          <View key={index} testID={`face-container-${index}`}>
            {/* Bounding box – Requirement 4.2 */}
            <View
              testID={`bounding-box-${index}`}
              style={[
                styles.boundingBox,
                {
                  left: x,
                  top: y,
                  width,
                  height,
                  borderColor,
                },
              ]}
            />
            {/* Label – Requirements 4.3, 4.4 */}
            <View
              testID={`label-container-${index}`}
              style={[styles.labelContainer, { left: x, top: y + height }]}
            >
              <Text testID={`label-text-${index}`} style={styles.labelText}>
                {label}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
});

RecognitionDisplayComponent.displayName = 'RecognitionDisplayComponent';

export default RecognitionDisplayComponent;

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
  },
  boundingBox: {
    position: 'absolute',
    borderWidth: 2,
    borderStyle: 'solid',
    backgroundColor: 'transparent',
  },
  labelContainer: {
    position: 'absolute',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: 2,
  },
  labelText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
});
