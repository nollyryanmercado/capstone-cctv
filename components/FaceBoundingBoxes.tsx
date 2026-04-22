/**
 * FaceBoundingBoxes - CCTV-style face detection overlay
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { DetectedFace } from '../services/RecognitionService';

interface FaceBoundingBoxesProps {
  faces: DetectedFace[];
  cameraWidth: number;
  cameraHeight: number;
}

export function FaceBoundingBoxes({ faces, cameraWidth, cameraHeight }: FaceBoundingBoxesProps) {
  if (!faces || faces.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      {faces.map((face, index) => {
        const left = face.location.left * cameraWidth;
        const top = face.location.top * cameraHeight;
        const width = (face.location.right - face.location.left) * cameraWidth;
        const height = (face.location.bottom - face.location.top) * cameraHeight;

        const isRecognized = face.recognized && face.identity;
        const borderColor = isRecognized ? '#00FF00' : '#FF0000';
        const backgroundColor = isRecognized ? 'rgba(0, 255, 0, 0.1)' : 'rgba(255, 0, 0, 0.1)';

        const boxStyle = {
          position: 'absolute' as const,
          left: left,
          top: top,
          width: width,
          height: height,
          borderWidth: 2,
          borderColor: borderColor,
          backgroundColor: backgroundColor,
          borderRadius: 4,
        };

        const labelStyle = {
          position: 'absolute' as const,
          left: left,
          top: Math.max(0, top - 25),
          backgroundColor: borderColor,
          paddingHorizontal: 6,
          paddingVertical: 2,
          borderRadius: 3,
          minWidth: 60,
        };

        return (
          <View key={`face-${index}`}>
            <View style={boxStyle}>
              {/* Corner brackets for CCTV look */}
              <View style={[styles.cornerBracket, styles.topLeft, { borderColor }]} />
              <View style={[styles.cornerBracket, styles.topRight, { borderColor }]} />
              <View style={[styles.cornerBracket, styles.bottomLeft, { borderColor }]} />
              <View style={[styles.cornerBracket, styles.bottomRight, { borderColor }]} />
            </View>
            
            {isRecognized && (
              <View style={labelStyle}>
                <Text style={styles.labelText}>{face.identity}</Text>
                <Text style={styles.confidenceText}>{Math.round(face.confidence * 100)}%</Text>
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    pointerEvents: 'none',
  },
  cornerBracket: {
    position: 'absolute',
    width: 15,
    height: 15,
    borderWidth: 2,
  },
  topLeft: {
    top: -2,
    left: -2,
    borderRightWidth: 0,
    borderBottomWidth: 0,
  },
  topRight: {
    top: -2,
    right: -2,
    borderLeftWidth: 0,
    borderBottomWidth: 0,
  },
  bottomLeft: {
    bottom: -2,
    left: -2,
    borderRightWidth: 0,
    borderTopWidth: 0,
  },
  bottomRight: {
    bottom: -2,
    right: -2,
    borderLeftWidth: 0,
    borderTopWidth: 0,
  },
  labelText: {
    color: '#000',
    fontSize: 11,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  confidenceText: {
    color: '#000',
    fontSize: 9,
    textAlign: 'center',
    marginTop: 1,
  },
});