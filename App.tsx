import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert, FlatList, KeyboardAvoidingView, Platform, Pressable,
  SafeAreaView, StyleSheet, Text, TextInput, View
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import { createTask, sortTasksBySchedule, toggleTaskCompletion, type Task } from './src/domain/tasks';

const STORAGE_KEY = '@daily-life-planner/tasks';

export default function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((value) => {
        if (active && value) {
          const parsed: unknown = JSON.parse(value);
          if (Array.isArray(parsed)) setTasks(parsed as Task[]);
        }
      })
      .catch(() => Alert.alert('Storage issue', 'Your saved activities could not be loaded.'))
      .finally(() => { if (active) setLoaded(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (loaded) {
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(tasks))
        .catch(() => Alert.alert('Save issue', 'Your latest changes could not be saved.'));
    }
  }, [tasks, loaded]);

  const orderedTasks = useMemo(() => sortTasksBySchedule(tasks), [tasks]);
  const today = new Date().toISOString().slice(0, 10);
  const todayTasks = orderedTasks.filter((task) => task.date === today);
  const completedCount = todayTasks.filter((task) => task.completed).length;

  const addTask = () => {
    if (!title.trim()) {
      Alert.alert('Add an activity', 'Please enter an activity title first.');
      return;
    }
    try {
      const task = createTask({
        title,
        description,
        category: 'Personal',
        date: today,
        time: new Date().toTimeString().slice(0, 5)
      });
      setTasks((current) => [...current, task]);
      setTitle('');
      setDescription('');
    } catch (error) {
      Alert.alert('Could not add activity', error instanceof Error ? error.message : 'Please try again.');
    }
  };

  const toggleTask = (id: string) => {
    setTasks((current) => current.map((task) => task.id === id ? toggleTaskCompletion(task) : task));
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <Text style={styles.eyebrow}>YOUR PERSONAL SPACE</Text>
          <Text style={styles.heading}>Daily Life Planner</Text>
          <Text style={styles.subtitle}>Plan your day. Organize your life.</Text>
        </View>

        <View style={styles.summary}>
          <View>
            <Text style={styles.summaryLabel}>TODAY'S PROGRESS</Text>
            <Text style={styles.progress}>{completedCount} of {todayTasks.length} completed</Text>
          </View>
          <Text style={styles.percent}>{todayTasks.length ? Math.round(completedCount / todayTasks.length * 100) : 0}%</Text>
        </View>

        <Text style={styles.sectionTitle}>Add an activity</Text>
        <View style={styles.form}>
          <TextInput value={title} onChangeText={setTitle} placeholder="What do you need to do?" placeholderTextColor="#9993A8" style={styles.input} returnKeyType="done" onSubmitEditing={addTask} />
          <TextInput value={description} onChangeText={setDescription} placeholder="Add a note (optional)" placeholderTextColor="#9993A8" style={[styles.input, styles.note]} />
          <Pressable accessibilityRole="button" onPress={addTask} style={styles.addButton}>
            <Text style={styles.addButtonText}>+ Add to today</Text>
          </Pressable>
        </View>

        <View style={styles.listHeader}>
          <Text style={styles.sectionTitle}>Today's routine</Text>
          <Text style={styles.count}>{todayTasks.length} ACTIVITIES</Text>
        </View>

        <FlatList
          data={todayTasks}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={<View style={styles.empty}><Text style={styles.emptyTitle}>A fresh start ✨</Text><Text style={styles.emptyText}>Add your first activity and make today count.</Text></View>}
          renderItem={({ item }) => (
            <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: item.completed }} onPress={() => toggleTask(item.id)} style={styles.task}>
              <View style={[styles.check, item.completed && styles.checked]}>{item.completed ? <Text style={styles.checkmark}>✓</Text> : null}</View>
              <View style={styles.taskBody}>
                <Text style={[styles.taskTitle, item.completed && styles.done]}>{item.title}</Text>
                {!!item.description && <Text style={styles.taskDescription}>{item.description}</Text>}
                <Text style={styles.taskMeta}>{item.time} · {item.category}</Text>
              </View>
            </Pressable>
          )}
        />
        <Text style={styles.footer}>Created by samrat-smju</Text>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F7F5FF' },
  container: { flex: 1, paddingHorizontal: 22, paddingTop: 22 },
  header: { marginBottom: 22 },
  eyebrow: { color: '#8C7AB8', fontSize: 10, fontWeight: '800', letterSpacing: 2 },
  heading: { color: '#28223A', fontSize: 29, fontWeight: '800', marginTop: 8 },
  subtitle: { color: '#817A91', fontSize: 14, marginTop: 5 },
  summary: { backgroundColor: '#EAE4FF', borderRadius: 20, padding: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 },
  summaryLabel: { color: '#77669F', fontSize: 10, fontWeight: '800', letterSpacing: 1.3 },
  progress: { color: '#30264A', fontSize: 16, fontWeight: '700', marginTop: 6 },
  percent: { color: '#6B50B5', fontSize: 25, fontWeight: '800' },
  sectionTitle: { color: '#302A40', fontSize: 17, fontWeight: '800' },
  form: { backgroundColor: '#FFFFFF', borderRadius: 18, padding: 14, marginTop: 12, marginBottom: 24 },
  input: { backgroundColor: '#F8F7FB', borderRadius: 11, paddingHorizontal: 13, paddingVertical: 12, color: '#302A40', fontSize: 14, marginBottom: 9 },
  note: { marginBottom: 12 },
  addButton: { backgroundColor: '#7658C8', borderRadius: 11, alignItems: 'center', paddingVertical: 13 },
  addButtonText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
  listHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  count: { color: '#958DA5', fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  list: { paddingTop: 12, paddingBottom: 12, flexGrow: 1 },
  task: { backgroundColor: '#FFFFFF', borderRadius: 15, padding: 14, marginBottom: 10, flexDirection: 'row', alignItems: 'flex-start' },
  check: { width: 22, height: 22, borderWidth: 1.5, borderColor: '#B8ACD8', borderRadius: 7, marginRight: 12, alignItems: 'center', justifyContent: 'center' },
  checked: { backgroundColor: '#7658C8', borderColor: '#7658C8' },
  checkmark: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  taskBody: { flex: 1 },
  taskTitle: { color: '#332D43', fontSize: 14, fontWeight: '700' },
  done: { color: '#9A94A7', textDecorationLine: 'line-through' },
  taskDescription: { color: '#817A91', fontSize: 12, marginTop: 4 },
  taskMeta: { color: '#9A91AF', fontSize: 11, marginTop: 7 },
  empty: { alignItems: 'center', padding: 28, marginTop: 12, backgroundColor: '#FFFFFF', borderRadius: 16 },
  emptyTitle: { color: '#43365F', fontWeight: '800', fontSize: 16 },
  emptyText: { color: '#91899F', fontSize: 12, marginTop: 7, textAlign: 'center' },
  footer: { textAlign: 'center', color: '#A49DB2', fontSize: 10, paddingVertical: 10 }
});