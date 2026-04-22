/**
 * Unit Tests for RecognitionDisplayComponent
 *
 * Task 24.4 – Test bounding box rendering, label display, coordinate
 * transformation, result clearing/updates, and multiple faces rendering.
 *
 * Requirements: 4.2, 4.3, 4.4, 4.5
 */

import React, { createRef } from 'react';
import { render, act } from '@testing-library/react-native';
import RecognitionDisplayComponent, {
  RecognitionDisplayHandle,
} from './RecognitionDisplayComponent';
import type { RecognitionResult, DetectedFace } from '../services/RecognitionAPIClient';

// ---------------------------------------------------------------------------
// Test helpers
// ---------------------------------------------------------------------------

function makeFace(overrides: Partial<DetectedFace> = {}): DetectedFace {
  return {
    location: { top: 0.1, right: 0.6, bottom: 0.5, left: 0.2 },
    identity: null,
    confidence: 0.9,
    recognized: false,
    ...overrides,
  };
}

function makeResult(faces: DetectedFace[]): RecognitionResult {
  return {
    faces,
    processingTimeMs: 50,
    faceCount: faces.length,
    timestamp: Date.now(),
  };
}

const CONTAINER_WIDTH = 400;
const CONTAINER_HEIGHT = 600;

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('RecognitionDisplayComponent', () => {
  // -------------------------------------------------------------------------
  // Null / empty results
  // -------------------------------------------------------------------------

  describe('null and empty results', () => {
    it('renders nothing when results prop is null', () => {
      const { queryByTestId } = render(
        <RecognitionDisplayComponent
          results={null}
          containerWidth={CONTAINER_WIDTH}
          containerHeight={CONTAINER_HEIGHT}
        />
      );
      expect(queryByTestId('recognition-overlay')).toBeNull();
    });

    it('renders nothing when results prop is undefined', () => {
      const { queryByTestId } = render(
        <RecognitionDisplayComponent
          containerWidth={CONTAINER_WIDTH}
          containerHeight={CONTAINER_HEIGHT}
        />
      );
      expect(queryByTestId('recognition-overlay')).toBeNull();
    });

    it('renders nothing when faces array is empty', () => {
      const { queryByTestId } = render(
        <RecognitionDisplayComponent
          results={makeResult([])}
          containerWidth={CONTAINER_WIDTH}
          containerHeight={CONTAINER_HEIGHT}
        />
      );
      expect(queryByTestId('recognition-overlay')).toBeNull();
    });
  });

  // -------------------------------------------------------------------------
  // Bounding box rendering – Requirement 4.2
  // -------------------------------------------------------------------------

  describe('bounding box rendering (Requirement 4.2)', () => {
    it('renders a bounding box for each detected face', () => {
      const faces = [makeFace(), makeFace({ location: { top: 0.6, right: 0.9, bottom: 0.9, left: 0.5 } })];
      const { getByTestId } = render(
        <RecognitionDisplayComponent
          results={makeResult(faces)}
          containerWidth={CONTAINER_WIDTH}
          containerHeight={CONTAINER_HEIGHT}
        />
      );
      expect(getByTestId('bounding-box-0')).toBeTruthy();
      expect(getByTestId('bounding-box-1')).toBeTruthy();
    });

    it('uses green border (#00FF00) for recognized faces', () => {
      const face = makeFace({ recognized: true, identity: 'Alice' });
      const { getByTestId } = render(
        <RecognitionDisplayComponent
          results={makeResult([face])}
          containerWidth={CONTAINER_WIDTH}
          containerHeight={CONTAINER_HEIGHT}
        />
      );
      const box = getByTestId('bounding-box-0');
      expect(box.props.style).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ borderColor: '#00FF00' }),
        ])
      );
    });

    it('uses yellow border (#FFFF00) for unknown faces', () => {
      const face = makeFace({ recognized: false, identity: null });
      const { getByTestId } = render(
        <RecognitionDisplayComponent
          results={makeResult([face])}
          containerWidth={CONTAINER_WIDTH}
          containerHeight={CONTAINER_HEIGHT}
        />
      );
      const box = getByTestId('bounding-box-0');
      expect(box.props.style).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ borderColor: '#FFFF00' }),
        ])
      );
    });

    it('applies 2px solid border to bounding boxes', () => {
      const face = makeFace();
      const { getByTestId } = render(
        <RecognitionDisplayComponent
          results={makeResult([face])}
          containerWidth={CONTAINER_WIDTH}
          containerHeight={CONTAINER_HEIGHT}
        />
      );
      const box = getByTestId('bounding-box-0');
      // The static style has borderWidth: 2 and borderStyle: 'solid'
      const flatStyle = Array.isArray(box.props.style)
        ? Object.assign({}, ...box.props.style)
        : box.props.style;
      expect(flatStyle.borderWidth).toBe(2);
    });
  });

  // -------------------------------------------------------------------------
  // Coordinate transformation – Requirement 9.4
  // -------------------------------------------------------------------------

  describe('coordinate transformation (normalized → pixels)', () => {
    it('transforms normalized coordinates to pixel positions correctly', () => {
      // location: top=0.1, right=0.6, bottom=0.5, left=0.2
      // Expected: x=80, y=60, width=160, height=240
      const face = makeFace({
        location: { top: 0.1, right: 0.6, bottom: 0.5, left: 0.2 },
      });
      const { getByTestId } = render(
        <RecognitionDisplayComponent
          results={makeResult([face])}
          containerWidth={CONTAINER_WIDTH}
          containerHeight={CONTAINER_HEIGHT}
        />
      );
      const box = getByTestId('bounding-box-0');
      const flatStyle = Array.isArray(box.props.style)
        ? Object.assign({}, ...box.props.style)
        : box.props.style;

      expect(flatStyle.left).toBeCloseTo(0.2 * CONTAINER_WIDTH);   // 80
      expect(flatStyle.top).toBeCloseTo(0.1 * CONTAINER_HEIGHT);   // 60
      expect(flatStyle.width).toBeCloseTo((0.6 - 0.2) * CONTAINER_WIDTH);  // 160
      expect(flatStyle.height).toBeCloseTo((0.5 - 0.1) * CONTAINER_HEIGHT); // 240
    });

    it('handles edge coordinates (0 and 1)', () => {
      const face = makeFace({
        location: { top: 0, right: 1, bottom: 1, left: 0 },
      });
      const { getByTestId } = render(
        <RecognitionDisplayComponent
          results={makeResult([face])}
          containerWidth={CONTAINER_WIDTH}
          containerHeight={CONTAINER_HEIGHT}
        />
      );
      const box = getByTestId('bounding-box-0');
      const flatStyle = Array.isArray(box.props.style)
        ? Object.assign({}, ...box.props.style)
        : box.props.style;

      expect(flatStyle.left).toBe(0);
      expect(flatStyle.top).toBe(0);
      expect(flatStyle.width).toBe(CONTAINER_WIDTH);
      expect(flatStyle.height).toBe(CONTAINER_HEIGHT);
    });

    it('scales correctly with different container dimensions', () => {
      const face = makeFace({
        location: { top: 0.5, right: 0.5, bottom: 1.0, left: 0.0 },
      });
      const W = 800;
      const H = 1200;
      const { getByTestId } = render(
        <RecognitionDisplayComponent
          results={makeResult([face])}
          containerWidth={W}
          containerHeight={H}
        />
      );
      const box = getByTestId('bounding-box-0');
      const flatStyle = Array.isArray(box.props.style)
        ? Object.assign({}, ...box.props.style)
        : box.props.style;

      expect(flatStyle.left).toBe(0);
      expect(flatStyle.top).toBe(600);
      expect(flatStyle.width).toBe(400);
      expect(flatStyle.height).toBe(600);
    });
  });

  // -------------------------------------------------------------------------
  // Label display – Requirements 4.3, 4.4
  // -------------------------------------------------------------------------

  describe('label display (Requirements 4.3, 4.4)', () => {
    it('displays the recognized person\'s name when face is recognized', () => {
      const face = makeFace({ recognized: true, identity: 'John Doe' });
      const { getByTestId } = render(
        <RecognitionDisplayComponent
          results={makeResult([face])}
          containerWidth={CONTAINER_WIDTH}
          containerHeight={CONTAINER_HEIGHT}
        />
      );
      expect(getByTestId('label-text-0').props.children).toBe('John Doe');
    });

    it('displays "Unknown" when face is detected but not recognized', () => {
      const face = makeFace({ recognized: false, identity: null });
      const { getByTestId } = render(
        <RecognitionDisplayComponent
          results={makeResult([face])}
          containerWidth={CONTAINER_WIDTH}
          containerHeight={CONTAINER_HEIGHT}
        />
      );
      expect(getByTestId('label-text-0').props.children).toBe('Unknown');
    });

    it('displays "Unknown" when recognized is true but identity is null', () => {
      const face = makeFace({ recognized: true, identity: null });
      const { getByTestId } = render(
        <RecognitionDisplayComponent
          results={makeResult([face])}
          containerWidth={CONTAINER_WIDTH}
          containerHeight={CONTAINER_HEIGHT}
        />
      );
      expect(getByTestId('label-text-0').props.children).toBe('Unknown');
    });

    it('renders label with white text color', () => {
      const face = makeFace({ recognized: true, identity: 'Alice' });
      const { getByTestId } = render(
        <RecognitionDisplayComponent
          results={makeResult([face])}
          containerWidth={CONTAINER_WIDTH}
          containerHeight={CONTAINER_HEIGHT}
        />
      );
      const label = getByTestId('label-text-0');
      const flatStyle = Array.isArray(label.props.style)
        ? Object.assign({}, ...label.props.style)
        : label.props.style;
      expect(flatStyle.color).toBe('#FFFFFF');
    });

    it('renders label container with semi-transparent background', () => {
      const face = makeFace();
      const { getByTestId } = render(
        <RecognitionDisplayComponent
          results={makeResult([face])}
          containerWidth={CONTAINER_WIDTH}
          containerHeight={CONTAINER_HEIGHT}
        />
      );
      const container = getByTestId('label-container-0');
      const flatStyle = Array.isArray(container.props.style)
        ? Object.assign({}, ...container.props.style)
        : container.props.style;
      // Background should be semi-transparent (contains rgba or has opacity)
      expect(flatStyle.backgroundColor).toMatch(/rgba/);
    });

    it('positions label near the bounding box', () => {
      const face = makeFace({
        location: { top: 0.1, right: 0.6, bottom: 0.5, left: 0.2 },
      });
      const { getByTestId } = render(
        <RecognitionDisplayComponent
          results={makeResult([face])}
          containerWidth={CONTAINER_WIDTH}
          containerHeight={CONTAINER_HEIGHT}
        />
      );
      const labelContainer = getByTestId('label-container-0');
      const flatStyle = Array.isArray(labelContainer.props.style)
        ? Object.assign({}, ...labelContainer.props.style)
        : labelContainer.props.style;

      // Label x should match bounding box x (left * containerWidth)
      expect(flatStyle.left).toBeCloseTo(0.2 * CONTAINER_WIDTH);
      // Label y should be at bottom of bounding box
      expect(flatStyle.top).toBeCloseTo(0.5 * CONTAINER_HEIGHT);
    });
  });

  // -------------------------------------------------------------------------
  // Multiple faces – Requirement 4.2
  // -------------------------------------------------------------------------

  describe('multiple faces rendering', () => {
    it('renders bounding boxes and labels for all faces simultaneously', () => {
      const faces = [
        makeFace({ recognized: true, identity: 'Alice', location: { top: 0.1, right: 0.4, bottom: 0.4, left: 0.0 } }),
        makeFace({ recognized: false, identity: null, location: { top: 0.1, right: 0.9, bottom: 0.4, left: 0.6 } }),
        makeFace({ recognized: true, identity: 'Bob', location: { top: 0.6, right: 0.5, bottom: 0.9, left: 0.2 } }),
      ];
      const { getByTestId } = render(
        <RecognitionDisplayComponent
          results={makeResult(faces)}
          containerWidth={CONTAINER_WIDTH}
          containerHeight={CONTAINER_HEIGHT}
        />
      );

      expect(getByTestId('bounding-box-0')).toBeTruthy();
      expect(getByTestId('bounding-box-1')).toBeTruthy();
      expect(getByTestId('bounding-box-2')).toBeTruthy();

      expect(getByTestId('label-text-0').props.children).toBe('Alice');
      expect(getByTestId('label-text-1').props.children).toBe('Unknown');
      expect(getByTestId('label-text-2').props.children).toBe('Bob');
    });

    it('applies correct colors to each face independently', () => {
      const faces = [
        makeFace({ recognized: true, identity: 'Alice' }),
        makeFace({ recognized: false }),
      ];
      const { getByTestId } = render(
        <RecognitionDisplayComponent
          results={makeResult(faces)}
          containerWidth={CONTAINER_WIDTH}
          containerHeight={CONTAINER_HEIGHT}
        />
      );

      const box0 = getByTestId('bounding-box-0');
      const box1 = getByTestId('bounding-box-1');

      const style0 = Array.isArray(box0.props.style)
        ? Object.assign({}, ...box0.props.style)
        : box0.props.style;
      const style1 = Array.isArray(box1.props.style)
        ? Object.assign({}, ...box1.props.style)
        : box1.props.style;

      expect(style0.borderColor).toBe('#00FF00');
      expect(style1.borderColor).toBe('#FFFF00');
    });
  });

  // -------------------------------------------------------------------------
  // updateResults / clearResults via ref – Requirement 4.1, 4.5
  // -------------------------------------------------------------------------

  describe('updateResults and clearResults via ref (Requirements 4.1, 4.5)', () => {
    it('updateResults() shows new faces', () => {
      const ref = createRef<RecognitionDisplayHandle>();
      const { queryByTestId } = render(
        <RecognitionDisplayComponent
          ref={ref}
          containerWidth={CONTAINER_WIDTH}
          containerHeight={CONTAINER_HEIGHT}
        />
      );

      // Initially no overlay
      expect(queryByTestId('recognition-overlay')).toBeNull();

      act(() => {
        ref.current?.updateResults(makeResult([makeFace({ recognized: true, identity: 'Alice' })]));
      });

      expect(queryByTestId('bounding-box-0')).toBeTruthy();
    });

    it('clearResults() removes all face overlays', () => {
      const ref = createRef<RecognitionDisplayHandle>();
      const face = makeFace({ recognized: true, identity: 'Alice' });
      const { queryByTestId } = render(
        <RecognitionDisplayComponent
          ref={ref}
          results={makeResult([face])}
          containerWidth={CONTAINER_WIDTH}
          containerHeight={CONTAINER_HEIGHT}
        />
      );

      expect(queryByTestId('bounding-box-0')).toBeTruthy();

      act(() => {
        ref.current?.clearResults();
      });

      expect(queryByTestId('recognition-overlay')).toBeNull();
    });

    it('updateResults() replaces previous results', () => {
      const ref = createRef<RecognitionDisplayHandle>();
      const initialFaces = [
        makeFace({ recognized: true, identity: 'Alice' }),
        makeFace({ recognized: false }),
      ];
      const { queryByTestId } = render(
        <RecognitionDisplayComponent
          ref={ref}
          results={makeResult(initialFaces)}
          containerWidth={CONTAINER_WIDTH}
          containerHeight={CONTAINER_HEIGHT}
        />
      );

      expect(queryByTestId('bounding-box-0')).toBeTruthy();
      expect(queryByTestId('bounding-box-1')).toBeTruthy();

      act(() => {
        ref.current?.updateResults(makeResult([makeFace({ recognized: true, identity: 'Bob' })]));
      });

      expect(queryByTestId('bounding-box-0')).toBeTruthy();
      expect(queryByTestId('bounding-box-1')).toBeNull();
    });

    it('updateResults() with empty faces clears the overlay', () => {
      const ref = createRef<RecognitionDisplayHandle>();
      const { queryByTestId } = render(
        <RecognitionDisplayComponent
          ref={ref}
          results={makeResult([makeFace()])}
          containerWidth={CONTAINER_WIDTH}
          containerHeight={CONTAINER_HEIGHT}
        />
      );

      expect(queryByTestId('recognition-overlay')).toBeTruthy();

      act(() => {
        ref.current?.updateResults(makeResult([]));
      });

      expect(queryByTestId('recognition-overlay')).toBeNull();
    });
  });

  // -------------------------------------------------------------------------
  // Prop-driven updates
  // -------------------------------------------------------------------------

  describe('prop-driven updates', () => {
    it('updates display when results prop changes', () => {
      const face = makeFace({ recognized: true, identity: 'Alice' });
      const { queryByTestId, rerender } = render(
        <RecognitionDisplayComponent
          results={null}
          containerWidth={CONTAINER_WIDTH}
          containerHeight={CONTAINER_HEIGHT}
        />
      );

      expect(queryByTestId('recognition-overlay')).toBeNull();

      rerender(
        <RecognitionDisplayComponent
          results={makeResult([face])}
          containerWidth={CONTAINER_WIDTH}
          containerHeight={CONTAINER_HEIGHT}
        />
      );

      expect(queryByTestId('bounding-box-0')).toBeTruthy();
    });

    it('clears display when results prop becomes null', () => {
      const face = makeFace();
      const { queryByTestId, rerender } = render(
        <RecognitionDisplayComponent
          results={makeResult([face])}
          containerWidth={CONTAINER_WIDTH}
          containerHeight={CONTAINER_HEIGHT}
        />
      );

      expect(queryByTestId('recognition-overlay')).toBeTruthy();

      rerender(
        <RecognitionDisplayComponent
          results={null}
          containerWidth={CONTAINER_WIDTH}
          containerHeight={CONTAINER_HEIGHT}
        />
      );

      expect(queryByTestId('recognition-overlay')).toBeNull();
    });
  });
});
