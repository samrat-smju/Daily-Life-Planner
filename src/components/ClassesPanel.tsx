import React, { useMemo, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { extractTimetableFromImage } from '../services/timetableImageImport';
import { validateClassEntry, type ClassCandidate, type ClassEntry, type Weekday } from '../domain/timetable';
import WheelTimePicker from './WheelTimePicker';

type Colors = { background: string; surface: string; surfaceAlt: string; text: string; muted: string; accent: string; border: string; danger: string; };
type Props = { entries: ClassEntry[]; onChange: (entries: ClassEntry[]) => void; colors: Colors };

const DAYS: Weekday[] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const fieldStyle = (colors: Colors) => ({ minHeight: 46, borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 12, color: colors.text, backgroundColor: colors.background, marginBottom: 10 });

export default function ClassesPanel({ entries, onChange, colors }: Props) {
  const [subject, setSubject] = useState('');
  const [weekday, setWeekday] = useState<Weekday>('Monday');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [room, setRoom] = useState('');
  const [teacher, setTeacher] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [sourceUri, setSourceUri] = useState<string | null>(null);
  const [candidates, setCandidates] = useState<ClassCandidate[]>([]);
  const [busy, setBusy] = useState(false);

  const sorted = useMemo(() => [...entries].sort((a, b) => DAYS.indexOf(a.weekday) - DAYS.indexOf(b.weekday) || a.startTime.localeCompare(b.startTime)), [entries]);

  const reset = () => { setSubject(''); setWeekday('Monday'); setStartTime('09:00'); setEndTime('10:00'); setRoom(''); setTeacher(''); setEditingId(null); };
  const save = () => {
    const row: Omit<ClassEntry, 'id'> = { subject, weekday, startTime, endTime, room, teacher, reminderMinutesBefore: 10 };
    const errors = validateClassEntry(row);
    if (errors.length) { Alert.alert('Check class details', errors.join('\n')); return; }
    const id = editingId ?? `class-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    onChange(editingId ? entries.map((item) => item.id === id ? { ...row, id } : item) : [...entries, { ...row, id }]);
    reset();
  };
  const edit = (item: ClassEntry) => { setSubject(item.subject); setWeekday(item.weekday); setStartTime(item.startTime); setEndTime(item.endTime); setRoom(item.room); setTeacher(item.teacher); setEditingId(item.id); };
  const importImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: false, quality: 0.9 });
    if (result.canceled || !result.assets[0]?.uri) return;
    const uri = result.assets[0].uri;
    setSourceUri(uri);
    setBusy(true);
    try {
      const extraction = await extractTimetableFromImage(uri);
      setCandidates(extraction.candidates);
      if (!extraction.candidates.length) Alert.alert('Text found, no timetable rows', 'The photo was read, but weekday and time pairs were not clear. Add the classes manually or try a clearer image.');
      else Alert.alert('Review extracted classes', `${extraction.candidates.length} possible class rows found. Review each row before saving.`);
    } catch (error) {
      Alert.alert('Could not read timetable', error instanceof Error ? error.message : 'Try another image.');
    } finally { setBusy(false); }
  };
  const acceptCandidate = (candidate: ClassCandidate, index: number) => {
    if (!candidate.subject.trim() || !candidate.endTime || candidate.needsReview) {
      Alert.alert('Needs review', 'This row is incomplete. Edit or add it manually before saving.');
      return;
    }
    const row: ClassEntry = { id: `class-${Date.now()}-${index}`, subject: candidate.subject, weekday: candidate.weekday, startTime: candidate.startTime, endTime: candidate.endTime, room: '', teacher: '', reminderMinutesBefore: 10 };
    const errors = validateClassEntry(row);
    if (errors.length) { Alert.alert('Needs review', errors.join('\n')); return; }
    onChange([...entries, row]);
    setCandidates((current) => current.filter((_, i) => i !== index));
  };

  return (
    <ScrollView contentContainerStyle={{ gap: 14, paddingBottom: 24 }}>
      <View style={{ padding: 17, borderRadius: 20, backgroundColor: colors.surface }}>
        <Text style={{ color: colors.text, fontSize: 20, fontWeight: '900' }}>Weekly class routine</Text>
        <Text style={{ color: colors.muted, marginTop: 5, lineHeight: 19 }}>Build your weekly timetable or import a photo and review the extracted rows.</Text>
        <Pressable onPress={importImage} disabled={busy} style={{ marginTop: 15, backgroundColor: colors.accent, padding: 14, borderRadius: 13, alignItems: 'center' }}>
          <Text style={{ color: '#fff', fontWeight: '900' }}>{busy ? 'Reading timetable…' : '＋ Import timetable photo'}</Text>
        </Pressable>
        {sourceUri ? <Image source={{ uri: sourceUri }} style={{ height: 125, borderRadius: 12, marginTop: 12 }} resizeMode="contain" /> : null}
      </View>

      {candidates.length > 0 && (
        <View style={{ padding: 15, borderRadius: 18, backgroundColor: colors.surface, gap: 10 }}>
          <Text style={{ color: colors.text, fontWeight: '900', fontSize: 16 }}>Review extracted rows ({candidates.length})</Text>
          <Text style={{ color: colors.muted, fontSize: 12 }}>OCR suggestions are not saved until you confirm them. Incomplete rows need manual correction.</Text>
          {candidates.map((candidate, index) => (
            <View key={candidate.sourceLine + index} style={{ padding: 11, borderRadius: 12, backgroundColor: colors.surfaceAlt, gap: 4 }}>
              <Text style={{ color: colors.text, fontWeight: '800' }}>{candidate.subject}</Text>
              <Text style={{ color: colors.muted }}>{candidate.weekday} · {candidate.startTime} – {candidate.endTime || 'End time missing'}</Text>
              {candidate.needsReview ? <Text style={{ color: colors.danger, fontSize: 11 }}>Needs review before saving</Text> : null}
              <View style={{ flexDirection: 'row', gap: 16, flexWrap: 'wrap' }}>
                <Pressable onPress={() => acceptCandidate(candidate, index)} style={{ alignSelf: 'flex-start', paddingVertical: 7 }}><Text style={{ color: colors.accent, fontWeight: '900' }}>Confirm and add</Text></Pressable>
                <Pressable onPress={() => { setSubject(candidate.subject); setWeekday(candidate.weekday); setStartTime(candidate.startTime); setEndTime(candidate.endTime || '10:00'); setEditingId(null); setCandidates((current) => current.filter((_, i) => i !== index)); }} style={{ alignSelf: 'flex-start', paddingVertical: 7 }}><Text style={{ color: colors.text, fontWeight: '800' }}>Edit this row</Text></Pressable>
              </View>
            </View>
          ))}
        </View>
      )}

      <View style={{ padding: 16, borderRadius: 18, backgroundColor: colors.surface, gap: 9 }}>
        <Text style={{ color: colors.text, fontSize: 16, fontWeight: '900' }}>{editingId ? 'Edit class' : 'Add class manually'}</Text>
        <TextInput value={subject} onChangeText={setSubject} placeholder="Subject / class name" placeholderTextColor={colors.muted} style={fieldStyle(colors)} />
        <Text style={{ color: colors.muted, fontSize: 11, fontWeight: '800' }}>WEEKDAY</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {DAYS.map((day) => <Pressable key={day} onPress={() => setWeekday(day)} style={{ paddingVertical: 8, paddingHorizontal: 10, borderRadius: 10, backgroundColor: weekday === day ? colors.accent : colors.surfaceAlt }}><Text style={{ color: weekday === day ? '#fff' : colors.text, fontSize: 11, fontWeight: '800' }}>{day.slice(0, 3)}</Text></Pressable>)}
        </View>
        <Text style={{ color: colors.muted, fontSize: 11, fontWeight: '800' }}>START TIME</Text>
        <WheelTimePicker value={startTime} onChange={setStartTime} accent={colors.accent} surface={colors.surfaceAlt} text={colors.text} muted={colors.muted} />
        <Text style={{ color: colors.muted, fontSize: 11, fontWeight: '800' }}>END TIME</Text>
        <WheelTimePicker value={endTime} onChange={setEndTime} accent={colors.accent} surface={colors.surfaceAlt} text={colors.text} muted={colors.muted} />
        <TextInput value={room} onChangeText={setRoom} placeholder="Room / location (optional)" placeholderTextColor={colors.muted} style={fieldStyle(colors)} />
        <TextInput value={teacher} onChangeText={setTeacher} placeholder="Teacher (optional)" placeholderTextColor={colors.muted} style={fieldStyle(colors)} />
        <Pressable onPress={save} style={{ backgroundColor: colors.accent, borderRadius: 12, padding: 14, alignItems: 'center' }}><Text style={{ color: '#fff', fontWeight: '900' }}>{editingId ? 'Save class' : 'Add to weekly timetable'}</Text></Pressable>
        {editingId ? <Pressable onPress={reset} style={{ padding: 9, alignItems: 'center' }}><Text style={{ color: colors.muted, fontWeight: '700' }}>Cancel edit</Text></Pressable> : null}
      </View>

      <View style={{ gap: 10 }}>
        <Text style={{ color: colors.text, fontWeight: '900', fontSize: 17 }}>Your timetable · {entries.length} classes</Text>
        {sorted.length === 0 ? <View style={{ padding: 18, borderRadius: 16, backgroundColor: colors.surface }}><Text style={{ color: colors.muted }}>No classes yet. Add one above or import a timetable image.</Text></View> : null}
        {DAYS.map((day) => {
          const dayRows = sorted.filter((item) => item.weekday === day);
          if (!dayRows.length) return null;
          return <View key={day} style={{ padding: 14, borderRadius: 16, backgroundColor: colors.surface, gap: 8 }}>
            <Text style={{ color: colors.accent, fontWeight: '900' }}>{day}</Text>
            {dayRows.map((item) => <View key={item.id} style={{ paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.border, flexDirection: 'row', gap: 10 }}>
              <View style={{ width: 94 }}><Text style={{ color: colors.text, fontWeight: '900' }}>{item.startTime}</Text><Text style={{ color: colors.muted, fontSize: 10 }}>to {item.endTime}</Text></View>
              <View style={{ flex: 1 }}><Text style={{ color: colors.text, fontWeight: '800' }}>{item.subject}</Text><Text style={{ color: colors.muted, fontSize: 11 }}>{[item.room, item.teacher].filter(Boolean).join(' · ') || 'Class'}</Text></View>
              <Pressable onPress={() => edit(item)}><Text style={{ color: colors.accent, fontWeight: '900' }}>Edit</Text></Pressable>
              <Pressable onPress={() => onChange(entries.filter((row) => row.id !== item.id))}><Text style={{ color: colors.danger, fontWeight: '900' }}>×</Text></Pressable>
            </View>)}
          </View>;
        })}
      </View>
    </ScrollView>
  );
}
