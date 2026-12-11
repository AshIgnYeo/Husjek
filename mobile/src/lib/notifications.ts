import * as Notifications from "expo-notifications";

const CHANNEL_ID = "rides";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function requestNotificationPermission(): Promise<boolean> {
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: "Ride updates",
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
  });
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const result = await Notifications.requestPermissionsAsync();
  return result.granted;
}

export function sendNotification(title: string, body: string) {
  Notifications.scheduleNotificationAsync({
    content: { title, body, sound: "default" },
    trigger: { channelId: CHANNEL_ID },
  }).catch(() => {});
}
