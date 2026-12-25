import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
  useColorScheme
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import {
  createTask,
  getLocalDateKey,
  shiftDate,
  sortTasksBySchedule,
  toggleTaskCompletion,
  updateTask,
  type Task,
  type TaskCategory,
  type TaskInput
} from './src/domain/tasks';

type TabKey = 'Today' | 'Calendar' | 'Classes' | 'Exams' | 'Settings';
type ThemeMode = 'light' | 'dark' | 'system';

type Palette = {
  background: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  muted: string;
  subtle: string;
  accent: string;
  accentSoft: string;
  border: string;
  danger: string;
  success: string;
};

const TASKS_KEY = '@daily-life-planner/tasks';
const THEME_KEY = '@daily-life-planner/theme';
const CATEGORIES: TaskCategory[] = ['Personal', 'Study', 'Class', 'Exam', 'Health', 'Work', 'Other'];

const LIGHT: Palette = {
  background: '#F7F5FF',
  surface: '#FFFFFF',
  surfaceAlt: '#EEE9FF',
  text: '#29243A',
  muted: '#817A91',
  subtle: '#A49DB2',
  accent: '#7658C8',
  accentSoft: '#E8E0FF',
  border: '#E8E3F0',
  danger: '#C64D67',
  success: '#27866E'
};

const DARK: Palette = {
  background: '#171522',
  surface: '#242132',
  surfaceAlt: '#322A47',
  text: '#F4F0FF',
  muted: '#B7AEC9',
  subtle: '#8F86A4',
  accent: '#B39AFF',
  accentSoft: '#40345F',
  border: '#3A3449',
  danger: '#FF829B',
  success: '#65C9A9'
};

function formatDateLabel(dateKey: string): string {
  const date = new Date(`${dateKey}T12:00:00`);
  return date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
}

function formatShortDate(dateKey: string): string {
  return new Date(`${dateKey}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export default function App() {
  const systemScheme = useColorScheme();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [themeMode, setThemeMode] = useState<ThemeMode>('system');
  const [activeTab, setActiveTab] = useState<TabKey>('Today');
  const [selectedDate, setSelectedDate] = useState(getLocalDateKey());
  const [loaded, setLoaded] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<TaskCategory>('Personal');
  const [date, setDate] = useState(getLocalDateKey());
  const [time, setTime] = useState('09:00');

  const isDark = themeMode === 'dark' || (themeMode === 'system' && systemScheme === 'dark');
  const colors = isDark ? DARK : LIGHT;

  useEffect(() => {
    let active = true;
    Promise.all([AsyncStorage.getItem(TASKS_KEY), AsyncStorage.getItem(THEME_KEY)])
      .then(([savedTasks, savedTheme]) => {
        if (!active) return;
        if (savedTasks) {
          const parsed: unknown = JSON.parse(savedTasks);
          if (Array.isArray(parsed)) setTasks(parsed as Task[]);
        }
        if (savedTheme === 'light' || savedTheme === 'dark' || savedTheme === 'system') {
          setThemeMode(savedTheme);
        }
      })
      .catch(() => Alert.alert('Storage issue', 'Some saved settings could not be loaded.'))
      .finally(() => { if (active) setLoaded(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.setItem(TASKS_KEY, JSON.stringify(tasks))
      .catch(() => Alert.alert('Save issue', 'Your latest activities could not be saved on this device.'));
  }, [tasks, loaded]);

  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.setItem(THEME_KEY, themeMode)
      .catch(() => Alert.alert('Save issue', 'Your theme preference could not be saved.'));
  }, [themeMode, loaded]);

  const orderedTasks = useMemo(() => sortTasksBySchedule(tasks), [tasks]);
  const todaysKey = getLocalDateKey();
  const visibleTasks = useMemo(() => {
    if (activeTab === 'Classes') return orderedTasks.filter((task) => task.category === 'Class');
    if (activeTab === 'Exams') return orderedTasks.filter((task) => task.category === 'Exam');
    if (activeTab === 'Calendar') return orderedTasks.filter((task) => task.date === selectedDate);
    if (activeTab === 'Today') return orderedTasks.filter((task) => task.date === todaysKey);
    return [];
  }, [activeTab, orderedTasks, selectedDate, todaysKey]);

  const todayTasks = orderedTasks.filter((task) => task.date === todaysKey);
  const completedToday = todayTasks.filter((task) => task.completed).length;
  const percentDone = todayTasks.length ? Math.round(completedToday / todayTasks.length * 100) : 0;

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setCategory('Personal');
    setDate(activeTab === 'Calendar' ? selectedDate : todaysKey);
    setTime('09:00');
    setEditingId(null);
    setFormOpen(false);
  };

  const beginAdd = () => {
    setTitle('');
    setDescription('');
    setCategory(activeTab === 'Classes' ? 'Class' : activeTab === 'Exams' ? 'Exam' : 'Personal');
    setDate(activeTab === 'Calendar' ? selectedDate : todaysKey);
    setTime('09:00');
    setEditingId(null);
    setFormOpen(true);
  };

  const beginEdit = (task: Task) => {
    setTitle(task.title);
    setDescription(task.description);
    setCategory(task.category as TaskCategory);
    setDate(task.date);
    setTime(task.time);
    setEditingId(task.id);
    setFormOpen(true);
  };

  const saveTask = () => {
    const input: TaskInput = { title, description, category, date, time };
    try {
      if (editingId) {
        const existing = tasks.find((task) => task.id === editingId);
        if (!existing) throw new Error('This activity no longer exists');
        const updated = updateTask(existing, input);
        setTasks((current) => current.map((task) => task.id === editingId ? updated : task));
      } else {
        const created = createTask(input);
        setTasks((current) => [...current, created]);
      }
      if (activeTab === 'Calendar') setSelectedDate(date);
      resetForm();
    } catch (error) {
      Alert.alert('Check your activity', error instanceof Error ? error.message : 'Please review the details and try again.');
    }
  };

  const moveSelectedDate = (days: number) => {
    setSelectedDate((current) => {
      try { return shiftDate(current, days); }
      catch { return todaysKey; }
    });
  };

  const removeTask = (task: Task) => {
    Alert.alert('Delete activity?', `“${task.title}” will be removed from this device.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => setTasks((current) => current.filter((item) => item.id !== task.id)) }
    ]);
  };

  const selectTab = (tab: TabKey) => {
    setActiveTab(tab);
    setFormOpen(false);
    setEditingId(null);
    if (tab === 'Today') setSelectedDate(todaysKey);
  };

  const exportBackup = async () => {
    try {
      await Share.share({ title: 'Daily Life Planner backup', message: JSON.stringify({ app: 'Daily Life Planner', version: 1, tasks }, null, 2) });
    } catch {
      Alert.alert('Export unavailable', 'Your device could not open the share menu.');
    }
  };

  const clearAll = () => {
    Alert.alert('Clear all activities?', 'This permanently removes all activities stored on this device.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear all', style: 'destructive', onPress: () => setTasks([]) }
    ]);
  };

  const pageTitle = activeTab === 'Today' ? 'Your day, in focus' :
    activeTab === 'Calendar' ? 'Your calendar' :
    activeTab === 'Classes' ? 'Class routine' :
    activeTab === 'Exams' ? 'Exam planner' : 'Preferences';

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <View>
              <Text style={[styles.eyebrow, { color: colors.accent }]}>YOUR PERSONAL SPACE</Text>
              <Text style={[styles.brand, { color: colors.text }]}>Daily Life Planner</Text>
              <Text style={[styles.subtitle, { color: colors.muted }]}>Plan your day. Organize your life.</Text>
            </View>
            <View style={[styles.avatar, { backgroundColor: colors.accentSoft }]}>
              <Text style={[styles.avatarText, { color: colors.accent }]}>DL</Text>
            </View>
          </View>

          <View style={styles.pageHeadingRow}>
            <View style={styles.flex}>
              <Text style={[styles.pageTitle, { color: colors.text }]}>{pageTitle}</Text>
              <Text style={[styles.dateLabel, { color: colors.muted }]}>
                {activeTab === 'Calendar' ? formatDateLabel(selectedDate) : formatDateLabel(todaysKey)}
              </Text>
            </View>
            {activeTab !== 'Settings' && (
              <Pressable accessibilityRole="button" onPress={beginAdd} style={[styles.smallAdd, { backgroundColor: colors.accent }]}>
                <Text style={styles.smallAddText}>＋ New</Text>
              </Pressable>
            )}
          </View>

          {activeTab === 'Today' && (
            <View style={[styles.progressCard, { backgroundColor: colors.surfaceAlt }]}>
              <View style={styles.progressTop}>
                <View style={styles.flex}>
                  <Text style={[styles.cardEyebrow, { color: colors.muted }]}>TODAY'S PROGRESS</Text>
                  <Text style={[styles.progressTitle, { color: colors.text }]}>{completedToday} of {todayTasks.length} completed</Text>
                </View>
                <Text style={[styles.percent, { color: colors.accent }]}>{percentDone}%</Text>
              </View>
              <View style={[styles.progressTrack, { backgroundColor: colors.border }]}>
                <View style={[styles.progressFill, { backgroundColor: colors.accent, width: `${percentDone}%` }]} />
              </View>
            </View>
          )}

          {activeTab === 'Calendar' && (
            <View style={[styles.dateCard, { backgroundColor: colors.surface }]}>
              <View style={styles.dateNavigation}>
                <Pressable accessibilityLabel="Previous day" onPress={() => moveSelectedDate(-1)} style={[styles.dateArrow, { backgroundColor: colors.surfaceAlt }]}>
                  <Text style={[styles.dateArrowText, { color: colors.accent }]}>‹</Text>
                </Pressable>
                <View style={styles.flex}>
                  <Text style={[styles.dateCardText, { color: colors.text }]}>{formatShortDate(selectedDate)}</Text>
                  <Text style={[styles.dateCardSub, { color: colors.muted }]}>Choose a date to view your plan</Text>
                </View>
                <Pressable accessibilityLabel="Next day" onPress={() => moveSelectedDate(1)} style={[styles.dateArrow, { backgroundColor: colors.surfaceAlt }]}>
                  <Text style={[styles.dateArrowText, { color: colors.accent }]}>›</Text>
                </Pressable>
              </View>
              <TextInput
                accessibilityLabel="Selected date in year-month-day format"
                value={selectedDate}
                onChangeText={setSelectedDate}
                placeholder="YYYY-MM-DD"
                autoCapitalize="none"
                style={[styles.input, { color: colors.text, backgroundColor: colors.background, borderColor: colors.border }]}
              />
              <Pressable onPress={() => setSelectedDate(todaysKey)} style={styles.todayLink}>
                <Text style={[styles.todayLinkText, { color: colors.accent }]}>Jump to today</Text>
              </Pressable>
            </View>
          )}

          {activeTab !== 'Settings' && (
            <>
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                  {activeTab === 'Today' ? "Today's routine" :
                    activeTab === 'Calendar' ? 'Scheduled activities' :
                    activeTab === 'Classes' ? 'Your classes' : 'Upcoming exams'}
                </Text>
                <Text style={[styles.itemCount, { color: colors.subtle }]}>{visibleTasks.length} ITEMS</Text>
              </View>

              {formOpen && (
                <View style={[styles.formCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <View style={styles.formHeader}>
                    <Text style={[styles.formTitle, { color: colors.text }]}>{editingId ? 'Edit activity' : 'New activity'}</Text>
                    <Pressable onPress={resetForm}><Text style={[styles.cancelText, { color: colors.muted }]}>Close</Text></Pressable>
                  </View>
                  <TextInput value={title} onChangeText={setTitle} placeholder="Activity title" placeholderTextColor={colors.subtle} style={[styles.input, { color: colors.text, backgroundColor: colors.background, borderColor: colors.border }]} returnKeyType="next" />
                  <TextInput value={description} onChangeText={setDescription} placeholder="Description or notes (optional)" placeholderTextColor={colors.subtle} style={[styles.input, styles.descriptionInput, { color: colors.text, backgroundColor: colors.background, borderColor: colors.border }]} multiline />
                  <Text style={[styles.fieldLabel, { color: colors.muted }]}>CATEGORY</Text>
                  <View style={styles.chipWrap}>
                    {CATEGORIES.map((item) => (
                      <Pressable key={item} onPress={() => setCategory(item)} style={[styles.categoryChip, { backgroundColor: category === item ? colors.accent : colors.surfaceAlt }]}>
                        <Text style={[styles.categoryChipText, { color: category === item ? '#FFFFFF' : colors.text }]}>{item}</Text>
                      </Pressable>
                    ))}
                  </View>
                  <View style={styles.twoFields}>
                    <View style={styles.flex}>
                      <Text style={[styles.fieldLabel, { color: colors.muted }]}>DATE</Text>
                      <TextInput value={date} onChangeText={setDate} placeholder="YYYY-MM-DD" placeholderTextColor={colors.subtle} style={[styles.input, { color: colors.text, backgroundColor: colors.background, borderColor: colors.border }]} />
                    </View>
                    <View style={styles.timeField}>
                      <Text style={[styles.fieldLabel, { color: colors.muted }]}>TIME</Text>
                      <TextInput value={time} onChangeText={setTime} placeholder="09:00" placeholderTextColor={colors.subtle} style={[styles.input, { color: colors.text, backgroundColor: colors.background, borderColor: colors.border }]} />
                    </View>
                  </View>
                  <Pressable accessibilityRole="button" onPress={saveTask} style={[styles.primaryButton, { backgroundColor: colors.accent }]}>
                    <Text style={styles.primaryButtonText}>{editingId ? 'Save changes' : 'Add activity'}</Text>
                  </Pressable>
                </View>
              )}

              {visibleTasks.length === 0 ? (
                <View style={[styles.emptyCard, { backgroundColor: colors.surface }]}>
                  <Text style={styles.emptyEmoji}>✦</Text>
                  <Text style={[styles.emptyTitle, { color: colors.text }]}>A little space for what matters</Text>
                  <Text style={[styles.emptyText, { color: colors.muted }]}>Add an activity to start building your plan.</Text>
                  <Pressable onPress={beginAdd} style={[styles.primaryButton, { backgroundColor: colors.accent }]}>
                    <Text style={styles.primaryButtonText}>＋ Add your first activity</Text>
                  </Pressable>
                </View>
              ) : (
                <View style={styles.taskList}>
                  {visibleTasks.map((task) => (
                    <View key={task.id} style={[styles.taskCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                      <Pressable
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: task.completed }}
                        onPress={() => setTasks((current) => current.map((item) => item.id === task.id ? toggleTaskCompletion(item) : item))}
                        style={[styles.check, { borderColor: task.completed ? colors.success : colors.border, backgroundColor: task.completed ? colors.success : 'transparent' }]}
                      >
                        {task.completed ? <Text style={styles.checkmark}>✓</Text> : null}
                      </Pressable>
                      <View style={styles.taskContent}>
                        <Text style={[styles.taskName, { color: task.completed ? colors.subtle : colors.text, textDecorationLine: task.completed ? 'line-through' : 'none' }]}>{task.title}</Text>
                        {task.description ? <Text style={[styles.taskDescription, { color: colors.muted }]}>{task.description}</Text> : null}
                        <View style={styles.taskMetaRow}>
                          <Text style={[styles.taskMeta, { color: colors.accent }]}>{task.time}</Text>
                          <Text style={[styles.taskMeta, { color: colors.subtle }]}>· {task.category} · {formatShortDate(task.date)}</Text>
                        </View>
                        <View style={styles.taskActions}>
                          <Pressable onPress={() => beginEdit(task)}><Text style={[styles.actionText, { color: colors.accent }]}>Edit</Text></Pressable>
                          <Pressable onPress={() => removeTask(task)}><Text style={[styles.actionText, { color: colors.danger }]}>Delete</Text></Pressable>
                        </View>
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </>
          )}

          {activeTab === 'Settings' && (
            <View style={[styles.settingsCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Appearance</Text>
              <Text style={[styles.settingDescription, { color: colors.muted }]}>Choose how Daily Life Planner looks on this device.</Text>
              <View style={styles.themeOptions}>
                {(['light', 'dark', 'system'] as ThemeMode[]).map((mode) => (
                  <Pressable key={mode} onPress={() => setThemeMode(mode)} style={[styles.themeOption, { backgroundColor: themeMode === mode ? colors.accent : colors.surfaceAlt }]}>
                    <Text style={[styles.themeOptionText, { color: themeMode === mode ? '#FFFFFF' : colors.text }]}>{mode.charAt(0).toUpperCase() + mode.slice(1)}</Text>
                  </Pressable>
                ))}
              </View>
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Your data</Text>
              <Text style={[styles.settingDescription, { color: colors.muted }]}>Activities are saved locally on this device. Export a copy before changing phones.</Text>
              <Pressable onPress={exportBackup} style={[styles.secondaryButton, { borderColor: colors.border }]}>
                <Text style={[styles.secondaryButtonText, { color: colors.accent }]}>Export backup</Text>
              </Pressable>
              <Pressable onPress={clearAll} style={[styles.secondaryButton, styles.dangerButton, { borderColor: colors.border }]}>
                <Text style={[styles.secondaryButtonText, { color: colors.danger }]}>Delete all activities</Text>
              </Pressable>
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <Text style={[styles.settingDescription, { color: colors.muted }]}>Daily Life Planner · Version 0.1.0</Text>
              <Text style={[styles.credit, { color: colors.subtle }]}>Created by samrat-smju</Text>
            </View>
          )}

          {activeTab !== 'Settings' && (
            <Text style={[styles.footer, { color: colors.subtle }]}>Your plans stay on this device.</Text>
          )}
        </ScrollView>

        <View style={[styles.tabBar, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
          {(['Today', 'Calendar', 'Classes', 'Exams', 'Settings'] as TabKey[]).map((tab) => (
            <Pressable key={tab} accessibilityRole="button" accessibilityState={{ selected: activeTab === tab }} onPress={() => selectTab(tab)} style={styles.tabItem}>
              <Text style={[styles.tabIcon, { color: activeTab === tab ? colors.accent : colors.subtle }]}>
                {tab === 'Today' ? '◷' : tab === 'Calendar' ? '▦' : tab === 'Classes' ? '▤' : tab === 'Exams' ? '✎' : '⚙'}
              </Text>
              <Text style={[styles.tabLabel, { color: activeTab === tab ? colors.accent : colors.subtle, fontWeight: activeTab === tab ? '800' : '600' }]}>{tab}</Text>
            </Pressable>
          ))}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safe: { flex: 1 },
  page: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 28 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 26 },
  eyebrow: { fontSize: 9, fontWeight: '900', letterSpacing: 2 },
  brand: { fontSize: 25, fontWeight: '900', marginTop: 7 },
  subtitle: { fontSize: 12, marginTop: 5 },
  avatar: { width: 46, height: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 14, fontWeight: '900' },
  pageHeadingRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 18 },
  pageTitle: { fontSize: 21, fontWeight: '800' },
  dateLabel: { fontSize: 12, marginTop: 4 },
  smallAdd: { borderRadius: 12, paddingVertical: 10, paddingHorizontal: 15 },
  smallAddText: { color: '#FFFFFF', fontWeight: '800', fontSize: 12 },
  progressCard: { borderRadius: 20, padding: 17, marginBottom: 23 },
  progressTop: { flexDirection: 'row', alignItems: 'center' },
  cardEyebrow: { fontSize: 9, fontWeight: '900', letterSpacing: 1.5 },
  progressTitle: { fontSize: 16, fontWeight: '800', marginTop: 7 },
  percent: { fontSize: 25, fontWeight: '900' },
  progressTrack: { height: 7, borderRadius: 9, overflow: 'hidden', marginTop: 16 },
  progressFill: { height: 7, borderRadius: 9 },
  dateCard: { borderRadius: 18, padding: 15, marginBottom: 22 },
  dateNavigation: { flexDirection: 'row', alignItems: 'center', marginBottom: 15, gap: 12 },
  dateArrow: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  dateArrowText: { fontSize: 28, lineHeight: 31, fontWeight: '500' },
  dateCardText: { fontSize: 17, fontWeight: '800' },
  dateCardSub: { fontSize: 11, marginTop: 3 },
  todayLink: { alignSelf: 'flex-start', paddingTop: 1 },
  todayLinkText: { fontSize: 12, fontWeight: '800' },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '800' },
  itemCount: { fontSize: 9, fontWeight: '900', letterSpacing: 1 },
  formCard: { borderWidth: 1, borderRadius: 18, padding: 15, marginBottom: 17 },
  formHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 13 },
  formTitle: { fontSize: 16, fontWeight: '800' },
  cancelText: { fontSize: 12, fontWeight: '700' },
  input: { minHeight: 44, borderWidth: 1, borderRadius: 11, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13, marginBottom: 10 },
  descriptionInput: { minHeight: 66, textAlignVertical: 'top' },
  fieldLabel: { fontSize: 9, fontWeight: '900', letterSpacing: 1.2, marginBottom: 8, marginTop: 2 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginBottom: 13 },
  categoryChip: { paddingVertical: 8, paddingHorizontal: 11, borderRadius: 20 },
  categoryChipText: { fontSize: 11, fontWeight: '700' },
  twoFields: { flexDirection: 'row', gap: 10 },
  timeField: { width: 105 },
  primaryButton: { borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingVertical: 13, paddingHorizontal: 15, marginTop: 2 },
  primaryButtonText: { color: '#FFFFFF', fontSize: 13, fontWeight: '900' },
  emptyCard: { borderRadius: 18, padding: 22, alignItems: 'center', marginTop: 4 },
  emptyEmoji: { color: '#9B82E6', fontSize: 27, marginBottom: 8 },
  emptyTitle: { fontSize: 15, fontWeight: '800', textAlign: 'center' },
  emptyText: { fontSize: 12, textAlign: 'center', marginTop: 7, marginBottom: 17 },
  taskList: { gap: 10 },
  taskCard: { borderWidth: 1, borderRadius: 16, padding: 13, flexDirection: 'row', alignItems: 'flex-start' },
  check: { width: 22, height: 22, borderRadius: 7, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', marginRight: 11, marginTop: 1 },
  checkmark: { color: '#FFFFFF', fontSize: 13, fontWeight: '900' },
  taskContent: { flex: 1 },
  taskName: { fontSize: 14, fontWeight: '800' },
  taskDescription: { fontSize: 12, lineHeight: 17, marginTop: 5 },
  taskMetaRow: { flexDirection: 'row', alignItems: 'center', marginTop: 7 },
  taskMeta: { fontSize: 10, fontWeight: '700' },
  taskActions: { flexDirection: 'row', gap: 18, marginTop: 11 },
  actionText: { fontSize: 11, fontWeight: '900' },
  footer: { textAlign: 'center', fontSize: 10, marginTop: 22 },
  settingsCard: { borderWidth: 1, borderRadius: 18, padding: 17 },
  settingDescription: { fontSize: 12, lineHeight: 18, marginTop: 7 },
  themeOptions: { flexDirection: 'row', gap: 8, marginTop: 14 },
  themeOption: { flex: 1, alignItems: 'center', borderRadius: 11, paddingVertical: 11 },
  themeOptionText: { fontSize: 11, fontWeight: '800' },
  divider: { height: 1, marginVertical: 20 },
  secondaryButton: { borderWidth: 1, borderRadius: 11, paddingVertical: 12, paddingHorizontal: 13, marginTop: 11 },
  secondaryButtonText: { fontSize: 12, fontWeight: '800' },
  dangerButton: { marginTop: 8 },
  credit: { fontSize: 11, fontWeight: '800', marginTop: 5 },
  tabBar: { borderTopWidth: 1, flexDirection: 'row', paddingTop: 9, paddingBottom: Platform.OS === 'ios' ? 8 : 10, paddingHorizontal: 5 },
  tabItem: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, paddingVertical: 3 },
  tabIcon: { fontSize: 17, lineHeight: 21, fontWeight: '800' },
  tabLabel: { fontSize: 9 }
});
