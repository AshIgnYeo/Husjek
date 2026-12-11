import type { ExpoConfig } from "expo/config";

// CI passes the build number so every release installs over the previous one.
const buildNumber = Number(process.env.ANDROID_VERSION_CODE ?? 1);

const config: ExpoConfig = {
  name: "Husjek",
  slug: "husjek",
  version: `1.0.${buildNumber}`,
  orientation: "portrait",
  icon: "./assets/icon.png",
  userInterfaceStyle: "dark",
  backgroundColor: "#1a1a2e",
  android: {
    package: "com.husjek.app",
    versionCode: buildNumber,
    adaptiveIcon: {
      backgroundColor: "#1a1a2e",
      foregroundImage: "./assets/android-icon-foreground.png",
      backgroundImage: "./assets/android-icon-background.png",
      monochromeImage: "./assets/android-icon-monochrome.png",
    },
    predictiveBackGestureEnabled: false,
  },
  plugins: [
    [
      "expo-splash-screen",
      {
        backgroundColor: "#1a1a2e",
        image: "./assets/splash-icon.png",
        imageWidth: 180,
      },
    ],
    [
      "expo-location",
      {
        // Tracking runs as a foreground service started from the app, so the
        // "Allow all the time" background permission is not needed.
        isAndroidBackgroundLocationEnabled: false,
        isAndroidForegroundServiceEnabled: true,
        androidForegroundServiceIcon: "./assets/notification-icon.png",
      },
    ],
    [
      "expo-notifications",
      {
        icon: "./assets/notification-icon.png",
        color: "#10b981",
      },
    ],
  ],
};

export default config;
