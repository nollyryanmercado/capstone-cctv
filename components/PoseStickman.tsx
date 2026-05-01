/**
 * PoseStickman - Renders a stickman figure from pose landmarks
 */

import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Line, Circle, G } from 'react-native-svg';
import { StreamPose } from '../services/WebSocketStreamService';

interface PoseStickmanProps {
  pose?: StreamPose;
  cameraWidth: number;
  cameraHeight: number;
}

export function PoseStickman({ pose, cameraWidth, cameraHeight }: PoseStickmanProps) {
  if (!pose || !pose.pose || !Array.isArray(pose.pose)) {
    return null;
  }

  const landmarks = pose.pose;
  
  // MediaPipe pose landmark indices
  const POSE_CONNECTIONS = [
    // Face outline (simplified)
    [0, 1], [1, 2], [2, 3], [3, 7], [7, 4], [4, 5], [5, 6], [6, 8],
    
    // Shoulders
    [11, 12],
    
    // Left arm
    [11, 13], [13, 15], [15, 17], [15, 19], [15, 21],
    
    // Right arm  
    [12, 14], [14, 16], [16, 18], [16, 20], [16, 22],
    
    // Torso
    [11, 23], [12, 24], [23, 24],
    
    // Left leg
    [23, 25], [25, 27], [27, 29], [27, 31],
    
    // Right leg
    [24, 26], [26, 28], [28, 30], [28, 32]
  ];

  const renderStickman = () => {
    const lines: JSX.Element[] = [];
    const joints: JSX.Element[] = [];

    // Draw connections (bones)
    POSE_CONNECTIONS.forEach(([startIdx, endIdx], index) => {
      if (startIdx < landmarks.length && endIdx < landmarks.length) {
        const start = landmarks[startIdx];
        const end = landmarks[endIdx];
        
        // Only draw if both landmarks are visible
        if (start.visibility > 0.5 && end.visibility > 0.5) {
          const x1 = start.x * cameraWidth;
          const y1 = start.y * cameraHeight;
          const x2 = end.x * cameraWidth;
          const y2 = end.y * cameraHeight;
          
          // Color coding for different body parts
          let strokeColor = '#00FF00'; // Default green
          
          // Face connections - blue
          if (startIdx <= 10 || endIdx <= 10) {
            strokeColor = '#00BFFF';
          }
          // Arms - yellow
          else if ((startIdx >= 11 && startIdx <= 22) || (endIdx >= 11 && endIdx <= 22)) {
            strokeColor = '#FFD700';
          }
          // Legs - red
          else if (startIdx >= 23 || endIdx >= 23) {
            strokeColor = '#FF4500';
          }
          
          lines.push(
            <Line
              key={`line-${index}`}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={strokeColor}
              strokeWidth="3"
              strokeLinecap="round"
            />
          );
        }
      }
    });

    // Draw joints (key landmarks)
    const keyJoints = [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28]; // Nose, shoulders, elbows, wrists, hips, knees, ankles
    
    keyJoints.forEach((jointIdx) => {
      if (jointIdx < landmarks.length) {
        const joint = landmarks[jointIdx];
        
        if (joint.visibility > 0.5) {
          const x = joint.x * cameraWidth;
          const y = joint.y * cameraHeight;
          
          // Color coding for joints
          let fillColor = '#FFFFFF';
          let strokeColor = '#000000';
          
          if (jointIdx === 0) { // Nose - special color
            fillColor = '#FF69B4';
            strokeColor = '#FF1493';
          } else if (jointIdx >= 11 && jointIdx <= 16) { // Arms
            fillColor = '#FFD700';
            strokeColor = '#FFA500';
          } else if (jointIdx >= 23) { // Legs
            fillColor = '#FF4500';
            strokeColor = '#FF0000';
          }
          
          joints.push(
            <Circle
              key={`joint-${jointIdx}`}
              cx={x}
              cy={y}
              r="6"
              fill={fillColor}
              stroke={strokeColor}
              strokeWidth="2"
            />
          );
        }
      }
    });

    return (
      <G>
        {lines}
        {joints}
      </G>
    );
  };

  return (
    <View style={styles.container}>
      <Svg
        width={cameraWidth}
        height={cameraHeight}
        style={styles.svg}
      >
        {renderStickman()}
      </Svg>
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
  svg: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
});