/**
 * FaceBoundingBoxes - Enhanced CCTV-style overlay with pose detection
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { DetectedFace, EnhancedFace, PoseData } from '../services/RecognitionService';
import { StreamFace, StreamPose } from '../services/WebSocketStreamService';

interface TrackedObject {
  track_id: number;
  bounding_box: { x: number; y: number; width: number; height: number };
  object_type?: string;
  category?: string;
  classification_confidence?: number;
  activity?: string;
  name: string | null;
  confidence: number | null;
  has_face: boolean;
  face_bounding_box: { x: number; y: number; width: number; height: number } | null;
}

export type { TrackedObject };

interface FaceBoundingBoxesProps {
  faces?: DetectedFace[] | EnhancedFace[] | StreamFace[];
  pose?: PoseData | StreamPose;
  cameraWidth: number;
  cameraHeight: number;
  isEnhanced?: boolean;
  trackedObjects?: TrackedObject[];
}

export function FaceBoundingBoxes({ 
  faces, 
  pose, 
  cameraWidth, 
  cameraHeight, 
  isEnhanced = false,
  trackedObjects
}: FaceBoundingBoxesProps) {
  
  // Server returns pixel coords based on ~640x480 processed image; scale to screen
  const PROC_WIDTH = 640;
  const PROC_HEIGHT = 480;
  const scaleX = cameraWidth / PROC_WIDTH;
  const scaleY = cameraHeight / PROC_HEIGHT;

  const renderStreamFaces = (streamFaces: StreamFace[]) => {
    return streamFaces.map((face, index) => {
      const left = face.bounding_box.x * scaleX;
      const top = face.bounding_box.y * scaleY;
      const width = face.bounding_box.width * scaleX;
      const height = face.bounding_box.height * scaleY;

      const isRecognized = face.name !== 'Unknown';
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
        <View key={`stream-face-${index}`}>
          <View style={boxStyle}>
            {/* Corner brackets for CCTV look */}
            <View style={[styles.cornerBracket, styles.topLeft, { borderColor }]} />
            <View style={[styles.cornerBracket, styles.topRight, { borderColor }]} />
            <View style={[styles.cornerBracket, styles.bottomLeft, { borderColor }]} />
            <View style={[styles.cornerBracket, styles.bottomRight, { borderColor }]} />
          </View>
          
          <View style={labelStyle}>
            <Text style={styles.labelText}>{face.name}</Text>
            <Text style={styles.confidenceText}>{Math.round(face.confidence * 100)}%</Text>
          </View>
        </View>
      );
    });
  };
  const renderEnhancedFaces = (enhancedFaces: EnhancedFace[]) => {
    return enhancedFaces.map((face, index) => {
      const left = face.bounding_box.x * scaleX;
      const top = face.bounding_box.y * scaleY;
      const width = face.bounding_box.width * scaleX;
      const height = face.bounding_box.height * scaleY;

      const isRecognized = face.name !== 'Unknown';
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
        <View key={`enhanced-face-${index}`}>
          <View style={boxStyle}>
            {/* Corner brackets for CCTV look */}
            <View style={[styles.cornerBracket, styles.topLeft, { borderColor }]} />
            <View style={[styles.cornerBracket, styles.topRight, { borderColor }]} />
            <View style={[styles.cornerBracket, styles.bottomLeft, { borderColor }]} />
            <View style={[styles.cornerBracket, styles.bottomRight, { borderColor }]} />
          </View>
          
          <View style={labelStyle}>
            <Text style={styles.labelText}>{face.name}</Text>
            <Text style={styles.confidenceText}>{Math.round(face.confidence * 100)}%</Text>
          </View>
        </View>
      );
    });
  };

  const renderBasicFaces = (basicFaces: DetectedFace[]) => {
    return basicFaces.map((face, index) => {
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
        <View key={`basic-face-${index}`}>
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
    });
  };

  const renderTrackedObjects = (objects: TrackedObject[]) => {
    return objects.map((obj, index) => {
      const left = obj.bounding_box.x * scaleX;
      const top = obj.bounding_box.y * scaleY;
      const width = obj.bounding_box.width * scaleX;
      const height = obj.bounding_box.height * scaleY;

      const borderColor = '#00FFFF'; // Cyan color for tracked objects
      const backgroundColor = 'rgba(0, 255, 255, 0.1)';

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

      // Build label text: Track #id, object type, activity, and name/confidence if has_face
      let labelText = `Track #${obj.track_id}`;
      
      // Add object type with emoji
      if (obj.object_type && obj.category) {
        const categoryEmoji = obj.category === 'human' ? '👤' : obj.category === 'animal' ? '🐾' : '📦';
        labelText += ` ${categoryEmoji} ${obj.object_type}`;
      }
      
      // Add activity
      if (obj.activity) {
        labelText += ` - ${obj.activity}`;
      }
      
      // Add face recognition if available
      if (obj.has_face && obj.name) {
        labelText += ` (${obj.name})`;
      }

      return (
        <View key={`tracked-object-${obj.track_id}`}>
          <View style={boxStyle}>
            {/* Corner brackets for CCTV look */}
            <View style={[styles.cornerBracket, styles.topLeft, { borderColor }]} />
            <View style={[styles.cornerBracket, styles.topRight, { borderColor }]} />
            <View style={[styles.cornerBracket, styles.bottomLeft, { borderColor }]} />
            <View style={[styles.cornerBracket, styles.bottomRight, { borderColor }]} />
          </View>
          
          <View style={labelStyle}>
            <Text style={styles.labelText}>{labelText}</Text>
            {obj.has_face && obj.confidence && (
              <Text style={styles.confidenceText}>{Math.round(obj.confidence * 100)}%</Text>
            )}
          </View>
        </View>
      );
    });
  };

  return (
    <View style={styles.container}>
      {/* Render faces */}
      {faces && faces.length > 0 && (
        // Check if it's StreamFace array (has bounding_box property)
        (faces[0] as any).bounding_box 
          ? renderStreamFaces(faces as StreamFace[])
          : isEnhanced 
            ? renderEnhancedFaces(faces as EnhancedFace[])
            : renderBasicFaces(faces as DetectedFace[])
      )}
      
      {/* Render tracked objects */}
      {trackedObjects && trackedObjects.length > 0 && renderTrackedObjects(trackedObjects)}
      
      {/* Render pose action overlay */}
      {pose && pose.action && pose.action !== 'No person detected' && (
        <View style={styles.actionOverlay}>
          <Text style={styles.actionText}>Action: {pose.action}</Text>
          {pose.confidence > 0 && (
            <Text style={styles.actionConfidence}>
              Confidence: {Math.round(pose.confidence * 100)}%
            </Text>
          )}
        </View>
      )}
      
      {/* Silent WebSocket mode indicator */}
      <View style={styles.enhancedIndicator}>
        <Text style={styles.enhancedText}>🔇 Silent WebSocket</Text>
      </View>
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
  actionOverlay: {
    position: 'absolute',
    top: 50,
    left: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.8)', // More opaque for better visibility
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#00BFFF',
  },
  actionText: {
    color: '#00BFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  actionConfidence: {
    color: '#00BFFF',
    fontSize: 10,
    marginTop: 2,
  },
  enhancedIndicator: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(0, 255, 0, 0.9)', // More visible
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  enhancedText: {
    color: '#000',
    fontSize: 10,
    fontWeight: 'bold',
  },
});