import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { getReminderDate, type Task } from '../domain/tasks';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false
  })
});

export async function prepareReminderNotifications(): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('planner-reminders', {
      name: 'Planner reminders',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 150, 250],
      sound: 'default',
      enableVibrate: true
    });
  }

  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
}

export async function scheduleTaskReminder(task: Task): Promise<string | null> {
  if (!task.reminderEnabled) return null;
  const fireAt = getReminderDate(task, task.reminderMinutesBefore ?? 10);
  if (!fireAt) return null;

  const permissionGranted = await prepareReminderNotifications();
  if (!permissionGranted) {
    throw new Error('Notification permission is not enabled. Allow notifications in Android Settings to receive reminders.');
  }

  return Notifications.scheduleNotificationAsync({
    content: {
      title: task.title,
      body: task.description || 'Your scheduled activity is coming up.',
      sound: 'default',
      data: { taskId: task.id, category: task.category }
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: fireAt,
      channelId: 'planner-reminders'
    }
  });
}

export async function cancelTaskReminder(notificationId?: string | null): Promise<void> {
  if (notificationId) {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  }
}
