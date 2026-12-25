import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { getTaskReminderDate, type Task } from '../domain/tasks';

export type ReminderPermissionState = 'granted' | 'denied' | 'undetermined';

export async function configureReminderChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('planner-reminders', {
    name: 'Planner reminders',
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 250, 150, 250],
    sound: 'default',
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC
  });
}

export async function getReminderPermissionState(): Promise<ReminderPermissionState> {
  const current = await Notifications.getPermissionsAsync();
  return current.granted ? 'granted' : current.status;
}

export async function requestReminderPermission(): Promise<boolean> {
  await configureReminderChannel();
  const existing = await Notifications.getPermissionsAsync();
  const permission = existing.granted ? existing : await Notifications.requestPermissionsAsync();
  return permission.granted;
}

export async function scheduleTaskReminder(task: Task): Promise<string | null> {
  if (!task.reminderEnabled || task.completed) return null;
  const permissionGranted = await requestReminderPermission();
  if (!permissionGranted) throw new Error('Notification permission is required to schedule reminders.');
  const triggerDate = getTaskReminderDate(task);
  if (triggerDate.getTime() <= Date.now()) {
    throw new Error('This reminder time has already passed. Choose a future time.');
  }
  const trigger: Notifications.DateTriggerInput = {
    type: Notifications.SchedulableTriggerInputTypes.DATE,
    date: triggerDate,
    channelId: Platform.OS === 'android' ? 'planner-reminders' : undefined
  };
  return Notifications.scheduleNotificationAsync({
    content: {
      title: task.title,
      body: task.reminderMinutesBefore ? `Coming up in ${task.reminderMinutesBefore} minutes` : `It's time for ${task.title}`,
      sound: 'default',
      data: { taskId: task.id, kind: 'planner-reminder' }
    },
    trigger
  });
}

export async function cancelTaskReminder(notificationId?: string | null): Promise<void> {
  if (!notificationId) return;
  await Notifications.cancelScheduledNotificationAsync(notificationId);
}

export async function snoozeTaskReminder(task: Task, minutes = 10): Promise<string> {
  const next = new Date(Date.now() + minutes * 60_000);
  return Notifications.scheduleNotificationAsync({
    content: {
      title: task.title,
      body: `Snoozed reminder · ${task.description || 'Your activity is waiting'}`,
      sound: 'default',
      data: { taskId: task.id, kind: 'planner-snooze' }
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: next,
      channelId: Platform.OS === 'android' ? 'planner-reminders' : undefined
    }
  });
}
