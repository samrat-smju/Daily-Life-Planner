import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert, Image, KeyboardAvoidingView, Platform, Pressable, SafeAreaView,
  ScrollView, Share, StyleSheet, Text, TextInput, View, useColorScheme
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import {
  createTask, getLocalDateKey, shiftDate, sortTasksBySchedule,
  toggleTaskCompletion, updateTask, type Task, type TaskCategory, type TaskInput
} from './src/domain/tasks';
import type { ClassEntry } from './src/domain/timetable';
import ClassesPanel from './src/components/ClassesPanel';
import WheelTimePicker from './src/components/WheelTimePicker';
import { cancelTaskReminder, scheduleTaskReminder } from './src/services/reminders';

type TabKey = 'Today' | 'Calendar' | 'Classes' | 'Exams' | 'Extras' | 'Alarms' | 'Settings';
type ThemeMode = 'light' | 'dark' | 'system';
type ThemeName = 'Ocean' | 'Sage' | 'Cream' | 'Lavender' | 'Midnight' | 'Graphite';
type Palette = { background: string; surface: string; surfaceAlt: string; text: string; muted: string; subtle: string; accent: string; accentSoft: string; border: string; danger: string; success: string; };

const TASKS_KEY = '@daily-life-planner/tasks';
const THEME_KEY = '@daily-life-planner/theme-v2';
const CLASSES_KEY = '@daily-life-planner/classes';
const CATEGORIES: TaskCategory[] = ['Personal', 'Study', 'Class', 'Exam', 'Health', 'Work', 'Other'];
const THEMES: Record<ThemeName, { light: Palette; dark: Palette }> = {
  Ocean: {
    light: { background:'#F3F8F8',surface:'#FFFFFF',surfaceAlt:'#E3F0EF',text:'#1C3438',muted:'#6C8588',subtle:'#9AAEB0',accent:'#347C80',accentSoft:'#D9ECEA',border:'#DCE9E8',danger:'#C25B62',success:'#31866C' },
    dark: { background:'#142326',surface:'#203438',surfaceAlt:'#2A4448',text:'#F0F8F7',muted:'#B1C6C6',subtle:'#829B9C',accent:'#75C5C2',accentSoft:'#294F51',border:'#355052',danger:'#FF9A9E',success:'#76D4B0' }
  },
  Sage: {
    light: { background:'#F5F7F1',surface:'#FFFFFF',surfaceAlt:'#E9EFE1',text:'#29392D',muted:'#758276',subtle:'#A0AA9D',accent:'#66845E',accentSoft:'#E0EAD9',border:'#E1E8DC',danger:'#B95F5F',success:'#3F8B68' },
    dark: { background:'#1D271F',surface:'#29362B',surfaceAlt:'#354536',text:'#F3F7F0',muted:'#B8C6B4',subtle:'#899A85',accent:'#A6C99A',accentSoft:'#394D3C',border:'#405344',danger:'#F29A91',success:'#8AD1A8' }
  },
  Cream: {
    light: { background:'#FAF7F0',surface:'#FFFFFF',surfaceAlt:'#F1EBDD',text:'#382F27',muted:'#86796A',subtle:'#B2A797',accent:'#A87542',accentSoft:'#F4E5D0',border:'#EDE4D7',danger:'#B95652',success:'#58836A' },
    dark: { background:'#29241F',surface:'#383128',surfaceAlt:'#494033',text:'#F9F3E9',muted:'#C6B9A7',subtle:'#988A79',accent:'#E0B17A',accentSoft:'#51412F',border:'#54483A',danger:'#F38D86',success:'#92C49B' }
  },
  Lavender: {
    light: { background:'#F7F5FB',surface:'#FFFFFF',surfaceAlt:'#EEE9F7',text:'#302B3D',muted:'#817A91',subtle:'#A49DB2',accent:'#7864B5',accentSoft:'#E9E2F7',border:'#E8E3F0',danger:'#C64D67',success:'#27866E' },
    dark: { background:'#1B1924',surface:'#292535',surfaceAlt:'#383147',text:'#F6F2FF',muted:'#B7AEC9',subtle:'#8F86A4',accent:'#B8A5F2',accentSoft:'#40345F',border:'#423B50',danger:'#FF829B',success:'#65C9A9' }
  },
  Midnight: {
    light: { background:'#F2F4FA',surface:'#FFFFFF',surfaceAlt:'#E5EAF6',text:'#1D2B45',muted:'#6C7B96',subtle:'#9AA6BA',accent:'#4266A8',accentSoft:'#DDE6F8',border:'#DFE5F0',danger:'#C45664',success:'#34836B' },
    dark: { background:'#111827',surface:'#1B2638',surfaceAlt:'#25354D',text:'#F1F5FC',muted:'#B0BED2',subtle:'#8091AA',accent:'#8DB5F3',accentSoft:'#2A4163',border:'#30415A',danger:'#FF8C99',success:'#75D0A6' }
  },
  Graphite: {
    light: { background:'#F4F5F6',surface:'#FFFFFF',surfaceAlt:'#E9EBED',text:'#25292D',muted:'#737B82',subtle:'#A0A7AD',accent:'#4D6878',accentSoft:'#DCE7EC',border:'#E1E5E8',danger:'#BD5960',success:'#41836A' },
    dark: { background:'#171A1D',surface:'#24292E',surfaceAlt:'#30373E',text:'#F2F4F5',muted:'#B4BBC1',subtle:'#828B93',accent:'#9CBBCB',accentSoft:'#334651',border:'#3B444B',danger:'#F18A91',success:'#7CC6A3' }
  }
};
const dateFromKey = (key: string) => new Date(`${key}T12:00:00`);
const keyFromDate = (date: Date) => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
const formatDate = (key: string) => dateFromKey(key).toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'});
const formatShortDate = (key: string) => dateFromKey(key).toLocaleDateString(undefined,{month:'short',day:'numeric'});

export default function App() {
  const systemScheme = useColorScheme();
  const [tasks,setTasks] = useState<Task[]>([]);
  const [classes,setClasses] = useState<ClassEntry[]>([]);
  const [themeMode,setThemeMode] = useState<ThemeMode>('system');
  const [themeName,setThemeName] = useState<ThemeName>('Ocean');
  const [activeTab,setActiveTab] = useState<TabKey>('Today');
  const [selectedDate,setSelectedDate] = useState(getLocalDateKey());
  const [loaded,setLoaded] = useState(false);
  const [formOpen,setFormOpen] = useState(false);
  const [editingId,setEditingId] = useState<string|null>(null);
  const [title,setTitle] = useState('');
  const [description,setDescription] = useState('');
  const [category,setCategory] = useState<TaskCategory>('Personal');
  const [date,setDate] = useState(getLocalDateKey());
  const [time,setTime] = useState('09:00');
  const [reminderEnabled,setReminderEnabled] = useState(true);
  const [reminderMinutesBefore,setReminderMinutesBefore] = useState(10);
  const [photoUri,setPhotoUri] = useState<string|null>(null);
  const [datePickerOpen,setDatePickerOpen] = useState(false);
  const [calendarPickerOpen,setCalendarPickerOpen] = useState(false);
  const isDark = themeMode === 'dark' || (themeMode === 'system' && systemScheme === 'dark');
  const colors = THEMES[themeName][isDark?'dark':'light'];

  useEffect(() => {
    let active = true;
    Promise.all([AsyncStorage.getItem(TASKS_KEY),AsyncStorage.getItem(THEME_KEY),AsyncStorage.getItem(CLASSES_KEY)])
      .then(([savedTasks,savedTheme,savedClasses]) => {
        if (!active) return;
        if (savedTasks) {
          const parsed: unknown = JSON.parse(savedTasks);
          if (Array.isArray(parsed)) setTasks(parsed.map((item) => ({...item,reminderEnabled:item.reminderEnabled??false,reminderMinutesBefore:item.reminderMinutesBefore??10,notificationId:item.notificationId??null,photoUri:item.photoUri??null})) as Task[]);
        }
        if (savedClasses) { const parsed: unknown = JSON.parse(savedClasses); if (Array.isArray(parsed)) setClasses(parsed as ClassEntry[]); }
        if (savedTheme) {
          const value = JSON.parse(savedTheme);
          if (['light','dark','system'].includes(value.mode)) setThemeMode(value.mode);
          if (Object.keys(THEMES).includes(value.name)) setThemeName(value.name);
        }
      })
      .catch(() => Alert.alert('Storage issue','Some saved information could not be loaded.'))
      .finally(() => { if (active) setLoaded(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => { if (loaded) AsyncStorage.setItem(TASKS_KEY,JSON.stringify(tasks)).catch(()=>Alert.alert('Save issue','Activities could not be saved.')); },[tasks,loaded]);
  useEffect(() => { if (loaded) AsyncStorage.setItem(CLASSES_KEY,JSON.stringify(classes)).catch(()=>Alert.alert('Save issue','Class timetable could not be saved.')); },[classes,loaded]);
  useEffect(() => { if (loaded) AsyncStorage.setItem(THEME_KEY,JSON.stringify({mode:themeMode,name:themeName})).catch(()=>Alert.alert('Save issue','Theme preference could not be saved.')); },[themeMode,themeName,loaded]);

  const orderedTasks = useMemo(() => sortTasksBySchedule(tasks),[tasks]);
  const todayKey = getLocalDateKey();
  const todayTasks = orderedTasks.filter((task)=>task.date===todayKey);
  const nextTask = orderedTasks.find((task)=>!task.completed && new Date(`${task.date}T${task.time}:00`).getTime()>=Date.now());
  const visibleTasks = useMemo(() => {
    if (activeTab==='Calendar') return orderedTasks.filter((task)=>task.date===selectedDate);
    if (activeTab==='Today') return todayTasks;
    if (activeTab==='Exams') return orderedTasks.filter((task)=>task.category==='Exam');
    if (activeTab==='Extras') return orderedTasks.filter((task)=>task.category==='Other');
    if (activeTab==='Alarms') return orderedTasks.filter((task)=>task.reminderEnabled);
    return [];
  },[activeTab,orderedTasks,selectedDate,todayKey]);

  const resetForm = () => { setTitle('');setDescription('');setCategory('Personal');setDate(activeTab==='Calendar'?selectedDate:todayKey);setTime('09:00');setReminderEnabled(true);setReminderMinutesBefore(10);setPhotoUri(null);setEditingId(null);setFormOpen(false); };
  const beginAdd = () => { setTitle('');setDescription('');setCategory(activeTab==='Exams'?'Exam':activeTab==='Extras'?'Other':'Personal');setDate(activeTab==='Calendar'?selectedDate:todayKey);setTime('09:00');setReminderEnabled(true);setReminderMinutesBefore(10);setPhotoUri(null);setEditingId(null);setFormOpen(true); };
  const beginEdit = (task:Task) => { setTitle(task.title);setDescription(task.description);setCategory(task.category as TaskCategory);setDate(task.date);setTime(task.time);setReminderEnabled(task.reminderEnabled??false);setReminderMinutesBefore(task.reminderMinutesBefore??10);setPhotoUri(task.photoUri??null);setEditingId(task.id);setFormOpen(true); };

  const saveTask = async () => {
    const input:TaskInput = {title,description,category,date,time,reminderEnabled,reminderMinutesBefore,photoUri};
    try {
      let next:Task;
      if (editingId) {
        const existing = tasks.find((item)=>item.id===editingId);
        if (!existing) throw new Error('This activity no longer exists.');
        await cancelTaskReminder(existing.notificationId);
        next = updateTask(existing,input);
      } else next = createTask(input);
      let notificationId: string | null = null;
      if (reminderEnabled) {
        try { notificationId = await scheduleTaskReminder(next); }
        catch { Alert.alert('Reminder unavailable', 'Your activity will still be saved, but notifications are not enabled. Check notification permission in Android Settings.'); }
      }
      next = {...next,reminderEnabled:reminderEnabled && Boolean(notificationId),notificationId};
      setTasks((current)=>editingId?current.map((item)=>item.id===editingId?next:item):[...current,next]);
      if (activeTab==='Calendar') setSelectedDate(date);
      resetForm();
    } catch (error) {
      Alert.alert('Could not save activity',error instanceof Error?error.message:'Please check the details and notification permission.');
    }
  };

  const removeTask = (task:Task) => Alert.alert('Delete activity?',`“${task.title}” will be removed from this device.`,[
    {text:'Cancel',style:'cancel'},
    {text:'Delete',style:'destructive',onPress:async()=>{await cancelTaskReminder(task.notificationId);setTasks((current)=>current.filter((item)=>item.id!==task.id));}}
  ]);
  const selectTab = (tab:TabKey) => { setActiveTab(tab);setFormOpen(false);setEditingId(null);if(tab==='Today')setSelectedDate(todayKey); };
  const exportBackup = async () => {
    try { await Share.share({title:'Daily Life Planner backup',message:JSON.stringify({app:'Daily Life Planner',version:2,tasks,classes,theme:{mode:themeMode,name:themeName}},null,2)}); }
    catch { Alert.alert('Export unavailable','Your device could not open the share menu.'); }
  };
  const pickPhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],allowsEditing:false,quality:0.85});
    if (!result.canceled && result.assets[0]) setPhotoUri(result.assets[0].uri);
  };
  const moveSelectedDate = (days:number) => { try { setSelectedDate((current)=>shiftDate(current,days)); } catch { setSelectedDate(todayKey); } };

  const pageTitle:Record<TabKey,string> = {Today:'Your day, in focus',Calendar:'Your calendar',Classes:'Class timetable',Exams:'Exam planner',Extras:'Everything else',Alarms:'Reminders & alarms',Settings:'Personalize your planner'};
  const showTaskForm = activeTab!=='Classes' && activeTab!=='Settings' && activeTab!=='Alarms';

  const TaskCard = ({task}:{task:Task}) => (
    <View style={[styles.taskCard,{backgroundColor:colors.surface,borderColor:colors.border}]}>
      <Pressable accessibilityRole="checkbox" accessibilityState={{checked:task.completed}} onPress={()=>setTasks((current)=>current.map((item)=>item.id===task.id?toggleTaskCompletion(item):item))} style={[styles.check,{borderColor:task.completed?colors.success:colors.border,backgroundColor:task.completed?colors.success:'transparent'}]}>{task.completed?<Text style={styles.checkmark}>✓</Text>:null}</Pressable>
      <View style={{flex:1}}>
        <Text style={{fontSize:15,fontWeight:'900',color:task.completed?colors.subtle:colors.text,textDecorationLine:task.completed?'line-through':'none'}}>{task.title}</Text>
        {task.description?<Text style={{color:colors.muted,fontSize:12,marginTop:5,lineHeight:18}}>{task.description}</Text>:null}
        {task.photoUri?<Image source={{uri:task.photoUri}} style={{width:90,height:58,borderRadius:9,marginTop:8}} />:null}
        <Text style={{color:colors.accent,fontSize:11,fontWeight:'800',marginTop:8}}>{task.time} · {task.category} · {formatShortDate(task.date)}</Text>
        <Text style={{color:task.reminderEnabled?colors.success:colors.subtle,fontSize:10,fontWeight:'800',marginTop:4}}>{task.reminderEnabled?'🔔 Reminder enabled':'No reminder'}</Text>
        <View style={{flexDirection:'row',gap:18,marginTop:10}}><Pressable onPress={()=>beginEdit(task)}><Text style={{color:colors.accent,fontWeight:'900',fontSize:11}}>Edit</Text></Pressable><Pressable onPress={()=>removeTask(task)}><Text style={{color:colors.danger,fontWeight:'900',fontSize:11}}>Delete</Text></Pressable></View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={[styles.safe,{backgroundColor:colors.background}]}>
      <StatusBar style={isDark?'light':'dark'} />
      <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}>
        <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <View style={{flex:1}}>
              <Text style={{fontSize:10,fontWeight:'900',letterSpacing:2,color:colors.accent}}>PLAN YOUR DAY · ORGANIZE YOUR LIFE</Text>
              <Text style={{fontSize:25,fontWeight:'900',color:colors.text,marginTop:6}}>Daily Life Planner</Text>
              <Text style={{fontSize:12,color:colors.muted,marginTop:4}}>{formatDate(todayKey)}</Text>
            </View>
            <View style={{width:48,height:48,borderRadius:16,backgroundColor:colors.accent,alignItems:'center',justifyContent:'center'}}><Text style={{fontSize:16,fontWeight:'900',color:'#FFFFFF'}}>DL</Text></View>
          </View>

          <View style={styles.pageHeadingRow}>
            <View style={{flex:1}}><Text style={{fontSize:21,fontWeight:'900',color:colors.text}}>{pageTitle[activeTab]}</Text><Text style={{fontSize:12,color:colors.muted,marginTop:4}}>{activeTab==='Calendar'?formatDate(selectedDate):activeTab==='Classes'?'Organize your week':activeTab==='Alarms'?'Never miss an important moment':formatDate(todayKey)}</Text></View>
            {showTaskForm?<Pressable onPress={beginAdd} style={{backgroundColor:colors.accent,borderRadius:13,paddingVertical:11,paddingHorizontal:15}}><Text style={{color:'#fff',fontWeight:'900'}}>＋ New</Text></Pressable>:null}
          </View>

          {activeTab==='Today' && <>
            <View style={[styles.heroCard,{backgroundColor:colors.accent}]}>
              <Text style={{color:'#FFFFFF',fontSize:10,fontWeight:'900',letterSpacing:1.5}}>YOUR NEXT MOMENT</Text>
              <Text style={{color:'#FFFFFF',fontSize:22,fontWeight:'900',marginTop:9}}>{nextTask?.title??'Your day is open'}</Text>
              <Text style={{color:'#EAF5F4',fontSize:12,marginTop:5}}>{nextTask? `${nextTask.time} · ${nextTask.category}` : 'Add a plan, class or reminder to get started.'}</Text>
              <View style={{flexDirection:'row',justifyContent:'space-between',marginTop:18}}><Text style={{color:'#FFFFFF',fontWeight:'800',fontSize:11}}>{todayTasks.filter((task)=>task.completed).length} / {todayTasks.length} completed</Text><Text style={{color:'#FFFFFF',fontWeight:'800',fontSize:11}}>{todayTasks.length?Math.round(todayTasks.filter((task)=>task.completed).length/todayTasks.length*100):0}%</Text></View>
              <View style={{height:6,borderRadius:8,backgroundColor:'#FFFFFF55',marginTop:8,overflow:'hidden'}}><View style={{height:6,width:`${todayTasks.length?todayTasks.filter((task)=>task.completed).length/todayTasks.length*100:0}%`,backgroundColor:'#FFFFFF',borderRadius:8}} /></View>
            </View>
            <View style={styles.sectionHeader}><Text style={{fontSize:17,fontWeight:'900',color:colors.text}}>Today's agenda</Text><Text style={{fontSize:10,color:colors.muted,fontWeight:'900'}}>{todayTasks.length} EVENTS</Text></View>
          </>}

          {activeTab==='Calendar' && <View style={[styles.card,{backgroundColor:colors.surface}]}>
            <View style={{flexDirection:'row',alignItems:'center',gap:12}}>
              <Pressable onPress={()=>moveSelectedDate(-1)} style={[styles.dateArrow,{backgroundColor:colors.surfaceAlt}]}><Text style={{fontSize:24,color:colors.accent}}>‹</Text></Pressable>
              <View style={{flex:1}}><Text style={{fontSize:17,fontWeight:'900',color:colors.text}}>{formatDate(selectedDate)}</Text><Text style={{fontSize:11,color:colors.muted,marginTop:3}}>Select a date to see your schedule</Text></View>
              <Pressable onPress={()=>moveSelectedDate(1)} style={[styles.dateArrow,{backgroundColor:colors.surfaceAlt}]}><Text style={{fontSize:24,color:colors.accent}}>›</Text></Pressable>
            </View>
            <Pressable onPress={()=>setCalendarPickerOpen(true)} style={[styles.secondaryButton,{borderColor:colors.border,marginTop:13}]}><Text style={{color:colors.accent,fontWeight:'900'}}>▦  Choose date from calendar</Text></Pressable>
            <Pressable onPress={()=>setSelectedDate(todayKey)} style={{paddingTop:12}}><Text style={{color:colors.accent,fontWeight:'900',fontSize:12}}>Jump to today</Text></Pressable>
            {calendarPickerOpen&&<DateTimePicker value={dateFromKey(selectedDate)} mode="date" display="calendar" onChange={(_,value)=>{setCalendarPickerOpen(false);if(value)setSelectedDate(keyFromDate(value));}} />}
          </View>}

          {activeTab==='Classes' && <ClassesPanel entries={classes} onChange={setClasses} colors={colors} />}

          {activeTab==='Settings' && <View style={[styles.card,{backgroundColor:colors.surface}]}>
            <Text style={{fontSize:17,fontWeight:'900',color:colors.text}}>Appearance</Text>
            <Text style={{fontSize:12,color:colors.muted,marginTop:5}}>Choose a color system for the entire app.</Text>
            <View style={{flexDirection:'row',flexWrap:'wrap',gap:8,marginTop:14}}>{(['Ocean','Sage','Cream','Lavender','Midnight','Graphite'] as ThemeName[]).map((name)=><Pressable key={name} onPress={()=>setThemeName(name)} style={{width:'31%',padding:11,borderRadius:12,backgroundColor:THEMES[name].light.accentSoft,borderWidth:themeName===name?2:0,borderColor:THEMES[name].light.accent}}><View style={{width:22,height:22,borderRadius:11,backgroundColor:THEMES[name].light.accent,marginBottom:7}}/><Text style={{fontSize:11,fontWeight:'900',color:THEMES[name].light.text}}>{name}</Text></Pressable>)}</View>
            <View style={{height:1,backgroundColor:colors.border,marginVertical:18}}/>
            <Text style={{fontSize:17,fontWeight:'900',color:colors.text}}>Display mode</Text>
            <View style={{flexDirection:'row',gap:8,marginTop:12}}>{(['light','dark','system'] as ThemeMode[]).map((mode)=><Pressable key={mode} onPress={()=>setThemeMode(mode)} style={{flex:1,padding:12,borderRadius:11,alignItems:'center',backgroundColor:themeMode===mode?colors.accent:colors.surfaceAlt}}><Text style={{fontSize:11,fontWeight:'900',color:themeMode===mode?'#fff':colors.text}}>{mode[0].toUpperCase()+mode.slice(1)}</Text></Pressable>)}</View>
            <View style={{height:1,backgroundColor:colors.border,marginVertical:18}}/>
            <Text style={{fontSize:17,fontWeight:'900',color:colors.text}}>Your data</Text>
            <Text style={{fontSize:12,color:colors.muted,lineHeight:19,marginTop:6}}>Your planner works offline. Export a backup before changing or reinstalling your phone app.</Text>
            <Pressable onPress={exportBackup} style={[styles.secondaryButton,{borderColor:colors.border,marginTop:13}]}><Text style={{color:colors.accent,fontWeight:'900'}}>Export planner backup</Text></Pressable>
            <Text style={{fontSize:11,color:colors.muted,marginTop:20}}>Daily Life Planner · Version 0.2.0</Text><Text style={{fontSize:11,color:colors.accent,fontWeight:'900',marginTop:5}}>Created by samrat-smju</Text>
          </View>}

          {showTaskForm && formOpen && <View style={[styles.card,{backgroundColor:colors.surface,borderColor:colors.border,borderWidth:1}]}>
            <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:12}}><Text style={{fontSize:17,fontWeight:'900',color:colors.text}}>{editingId?'Edit activity':'Create a plan'}</Text><Pressable onPress={resetForm}><Text style={{color:colors.muted,fontWeight:'800'}}>Close</Text></Pressable></View>
            <TextInput value={title} onChangeText={setTitle} placeholder="What do you need to do?" placeholderTextColor={colors.subtle} style={[styles.input,{backgroundColor:colors.background,borderColor:colors.border,color:colors.text}]} />
            <TextInput value={description} onChangeText={setDescription} placeholder="Notes, location or details (optional)" placeholderTextColor={colors.subtle} multiline style={[styles.input,{height:72,textAlignVertical:'top',backgroundColor:colors.background,borderColor:colors.border,color:colors.text}]} />
            <Text style={[styles.label,{color:colors.muted}]}>CATEGORY</Text>
            <View style={{flexDirection:'row',flexWrap:'wrap',gap:7,marginBottom:13}}>{CATEGORIES.map((item)=><Pressable key={item} onPress={()=>setCategory(item)} style={{paddingVertical:8,paddingHorizontal:11,borderRadius:18,backgroundColor:category===item?colors.accent:colors.surfaceAlt}}><Text style={{color:category===item?'#fff':colors.text,fontSize:11,fontWeight:'800'}}>{item}</Text></Pressable>)}</View>
            <Text style={[styles.label,{color:colors.muted}]}>DATE</Text>
            <Pressable onPress={()=>setDatePickerOpen(true)} style={[styles.input,{justifyContent:'center',backgroundColor:colors.background,borderColor:colors.border}]}><Text style={{color:colors.text,fontWeight:'800'}}>▦  {formatDate(date)}  ·  Change</Text></Pressable>
            {datePickerOpen&&<DateTimePicker value={dateFromKey(date)} mode="date" display="calendar" onChange={(_,value)=>{setDatePickerOpen(false);if(value)setDate(keyFromDate(value));}} />}
            <Text style={[styles.label,{color:colors.muted}]}>TIME · SCROLL THE WHEELS</Text>
            <WheelTimePicker value={time} onChange={setTime} accent={colors.accent} surface={colors.surfaceAlt} text={colors.text} muted={colors.muted} />
            <Text style={[styles.label,{color:colors.muted,marginTop:14}]}>REMINDER / ALARM NOTIFICATION</Text>
            <Pressable onPress={()=>setReminderEnabled((value)=>!value)} style={[styles.secondaryButton,{borderColor:colors.border,backgroundColor:reminderEnabled?colors.accentSoft:colors.surfaceAlt}]}><Text style={{color:reminderEnabled?colors.accent:colors.muted,fontWeight:'900'}}>{reminderEnabled?'🔔  Reminder is ON':'＋  Turn reminder ON'}</Text></Pressable>
            {reminderEnabled?<View style={{flexDirection:'row',flexWrap:'wrap',gap:7,marginTop:9,marginBottom:10}}>{[0,5,10,15,30,60].map((mins)=><Pressable key={mins} onPress={()=>setReminderMinutesBefore(mins)} style={{paddingVertical:8,paddingHorizontal:10,borderRadius:10,backgroundColor:reminderMinutesBefore===mins?colors.accent:colors.surfaceAlt}}><Text style={{fontSize:10,fontWeight:'900',color:reminderMinutesBefore===mins?'#fff':colors.text}}>{mins===0?'At time':`${mins}m before`}</Text></Pressable>)}</View>:null}
            <Pressable onPress={pickPhoto} style={[styles.secondaryButton,{borderColor:colors.border,marginTop:9}]}><Text style={{color:colors.accent,fontWeight:'900'}}>{photoUri?'Change attached photo':'＋ Attach a photo'}</Text></Pressable>
            {photoUri?<Image source={{uri:photoUri}} style={{height:105,borderRadius:12,marginTop:8,marginBottom:10}} resizeMode="cover"/>:null}
            <Pressable onPress={saveTask} style={[styles.primaryButton,{backgroundColor:colors.accent,marginTop:12}]}><Text style={{color:'#fff',fontWeight:'900'}}>{editingId?'Save changes':'Save to my agenda'}</Text></Pressable>
          </View>}

          {activeTab==='Alarms' && <View style={{gap:10}}><Text style={{color:colors.muted,fontSize:12,marginBottom:5}}>These activities have local reminder notifications enabled on this device.</Text>{visibleTasks.length===0?<View style={[styles.card,{backgroundColor:colors.surface}]}><Text style={{fontSize:16,fontWeight:'900',color:colors.text}}>No reminders yet</Text><Text style={{fontSize:12,color:colors.muted,marginTop:5}}>Create an activity and turn on its reminder to see it here.</Text></View>:visibleTasks.map((task)=><View key={task.id} style={[styles.taskCard,{backgroundColor:colors.surface,borderColor:colors.border}]}><View style={{flex:1}}><Text style={{color:colors.text,fontWeight:'900'}}>{task.title}</Text><Text style={{color:colors.muted,fontSize:11,marginTop:4}}>{task.date} · {task.time} · {task.reminderMinutesBefore??10} minutes before</Text></View><Pressable onPress={async()=>{await cancelTaskReminder(task.notificationId);setTasks((current)=>current.map((item)=>item.id===task.id?{...item,reminderEnabled:false,notificationId:null}:item));}}><Text style={{color:colors.danger,fontWeight:'900'}}>Turn off</Text></Pressable></View>)}</View>}

          {activeTab!=='Classes'&&activeTab!=='Settings'&&activeTab!=='Alarms'&&<>
            {activeTab!=='Today'&&<View style={styles.sectionHeader}><Text style={{fontSize:17,fontWeight:'900',color:colors.text}}>{activeTab==='Calendar'?'Scheduled activities':activeTab==='Exams'?'Upcoming exams':'Extra activities'}</Text><Text style={{fontSize:10,color:colors.muted,fontWeight:'900'}}>{visibleTasks.length} ITEMS</Text></View>}
            {visibleTasks.length===0?<View style={[styles.card,{backgroundColor:colors.surface,alignItems:'center'}]}><Text style={{fontSize:22,color:colors.accent}}>✦</Text><Text style={{fontSize:15,fontWeight:'900',color:colors.text,marginTop:7}}>{activeTab==='Today'?'Your day is clear':'Nothing scheduled here yet'}</Text><Text style={{fontSize:12,color:colors.muted,marginTop:5,textAlign:'center'}}>Add an activity or set a reminder to get started.</Text><Pressable onPress={beginAdd} style={[styles.primaryButton,{backgroundColor:colors.accent,marginTop:14}]}><Text style={{color:'#fff',fontWeight:'900'}}>＋ Add activity</Text></Pressable></View>:<View style={{gap:10}}>{visibleTasks.map((task)=><TaskCard key={task.id} task={task}/>)}</View>}
          </>}
          <Text style={{fontSize:10,color:colors.subtle,textAlign:'center',marginTop:22}}>Your plans stay on this device · Offline ready</Text>
        </ScrollView>
        <View style={[styles.tabBar,{backgroundColor:colors.surface,borderTopColor:colors.border}]}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:4,paddingHorizontal:7}}>
            {(['Today','Calendar','Classes','Exams','Extras','Alarms','Settings'] as TabKey[]).map((tab)=><Pressable key={tab} onPress={()=>selectTab(tab)} style={[styles.tabItem,{backgroundColor:activeTab===tab?colors.accentSoft:'transparent'}]}><Text style={{fontSize:16,color:activeTab===tab?colors.accent:colors.subtle}}>{tab==='Today'?'◷':tab==='Calendar'?'▦':tab==='Classes'?'▤':tab==='Exams'?'✎':tab==='Extras'?'✦':tab==='Alarms'?'♧':'⚙'}</Text><Text style={{fontSize:9,fontWeight:'900',color:activeTab===tab?colors.accent:colors.subtle}}>{tab}</Text></Pressable>)}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles=StyleSheet.create({
  safe:{flex:1},page:{paddingHorizontal:18,paddingTop:14,paddingBottom:26,gap:15},header:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:7},pageHeadingRow:{flexDirection:'row',alignItems:'center',marginBottom:3},heroCard:{borderRadius:22,padding:19,marginBottom:4},sectionHeader:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginTop:2,marginBottom:1},card:{borderRadius:19,padding:16},dateArrow:{width:40,height:40,borderRadius:12,alignItems:'center',justifyContent:'center'},secondaryButton:{borderWidth:1,borderRadius:12,paddingVertical:12,paddingHorizontal:13},input:{minHeight:46,borderWidth:1,borderRadius:12,paddingHorizontal:12,paddingVertical:10,fontSize:13,marginBottom:10},label:{fontSize:10,fontWeight:'900',letterSpacing:1.2,marginBottom:8,marginTop:4},primaryButton:{borderRadius:13,paddingVertical:14,paddingHorizontal:16,alignItems:'center'},taskCard:{borderWidth:1,borderRadius:17,padding:14,flexDirection:'row',gap:12,alignItems:'flex-start'},check:{width:23,height:23,borderRadius:8,borderWidth:1.5,alignItems:'center',justifyContent:'center',marginTop:1},checkmark:{color:'#fff',fontSize:13,fontWeight:'900'},tabBar:{borderTopWidth:1,paddingVertical:8},tabItem:{minWidth:61,alignItems:'center',justifyContent:'center',gap:3,paddingVertical:7,paddingHorizontal:9,borderRadius:12}
});
