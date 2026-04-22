export default {
  expo: {
    name: "Facial Recognition Camera",
    slug: "facial-recognition-camera",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/icon.png",
    userInterfaceStyle: "light",
    newArchEnabled: true,
    splash: {
      image: "./assets/splash-icon.png",
      resizeMode: "contain",
      backgroundColor: "#ffffff"
    },
    ios: {
      supportsTablet: true,
      bundleIdentifier: "com.example.facialrecognition",
      infoPlist: {
        NSCameraUsageDescription: "This app requires camera access for facial recognition"
      }
    },
    android: {
      package: "com.example.facialrecognition",
      adaptiveIcon: {
        foregroundImage: "./assets/adaptive-icon.png",
        backgroundColor: "#ffffff"
      },
      permissions: ["CAMERA"],
      edgeToEdgeEnabled: true,
      predictiveBackGestureEnabled: false
    },
    web: {
      favicon: "./assets/favicon.png"
    },
    plugins: [
      [
        "expo-camera",
        {
          cameraPermission: "Allow $(PRODUCT_NAME) to access your camera for facial recognition."
        }
      ]
    ]
  }
};
