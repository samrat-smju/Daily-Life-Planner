import React, { useEffect, useRef } from 'react';
import { ScrollView, Text, View } from 'react-native';

type Props = {
  value: string;
  onChange: (value: string) => void;
  accent: string;
  surface: string;
  text: string;
  muted: string;
};

const ROW_HEIGHT = 42;
const HOURS = Array.from({ length: 24 }, (_, index) => String(index).padStart(2, '0'));
const MINUTES = Array.from({ length: 60 }, (_, index) => String(index).padStart(2, '0'));

function WheelColumn({ values, selected, onSelect, ...colors }: {
  values: string[];
  selected: number;
  onSelect: (index: number) => void;
  accent: string;
  surface: string;
  text: string;
  muted: string;
}) {
  const ref = useRef<ScrollView>(null);
  useEffect(() => {
    ref.current?.scrollTo({ y: selected * ROW_HEIGHT, animated: false });
  }, [selected]);

  return (
    <View style={{ height: ROW_HEIGHT * 3, width: 76, overflow: 'hidden', borderRadius: 14, backgroundColor: colors.surface }}>
      <View pointerEvents="none" style={{ position: 'absolute', top: ROW_HEIGHT, height: ROW_HEIGHT, left: 5, right: 5, borderRadius: 9, backgroundColor: colors.accent + '22', zIndex: 1 }} />
      <ScrollView
        ref={ref}
        showsVerticalScrollIndicator={false}
        snapToInterval={ROW_HEIGHT}
        decelerationRate="fast"
        contentContainerStyle={{ paddingVertical: ROW_HEIGHT }}
        onMomentumScrollEnd={(event) => onSelect(Math.max(0, Math.min(values.length - 1, Math.round(event.nativeEvent.contentOffset.y / ROW_HEIGHT))))}
      >
        {values.map((item, index) => (
          <View key={item} style={{ height: ROW_HEIGHT, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontSize: 19, fontWeight: index === selected ? '900' : '500', color: index === selected ? colors.text : colors.muted }}>{item}</Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

export default function WheelTimePicker({ value, onChange, ...colors }: Props) {
  const [hourText = '09', minuteText = '00'] = value.split(':');
  const hour = Math.max(0, Math.min(23, Number(hourText) || 0));
  const minute = Math.max(0, Math.min(59, Number(minuteText) || 0));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, padding: 12, borderRadius: 18, backgroundColor: colors.surface }}>
      <WheelColumn values={HOURS} selected={hour} onSelect={(next) => onChange(`${String(next).padStart(2, '0')}:${minuteText.padStart(2, '0')}`)} {...colors} />
      <Text style={{ color: colors.accent, fontSize: 25, fontWeight: '900' }}>:</Text>
      <WheelColumn values={MINUTES} selected={minute} onSelect={(next) => onChange(`${hourText.padStart(2, '0')}:${String(next).padStart(2, '0')}`)} {...colors} />
    </View>
  );
}
