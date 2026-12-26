// Developer-only: see src/world/scenes/ArtLabScene.tsx. Reachable from Profile in development builds.
// Drag to turn, pinch to zoom. The numbers at the top are what we need from a real phone.
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { AppState, Pressable, View, type GestureResponderEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AgXToneMapping } from 'three';

import { Icon, T } from '@/components/ui';
import { color, font, radius, space } from '@/theme/tokens';
import { QUALITY, type QualityTier } from '@/world/core/quality';
import type { PerfSample } from '@/world/render/PerfProbe';
import { WorldCanvas } from '@/world/render/WorldCanvas';
import { ArtLabScene, OrbitView, type ArtClip, type ArtMood, type ArtMotion, type ArtView } from '@/world/scenes/ArtLabScene';

function Choice<V extends string | number>({ label, options, value, onChange }: { label: string; options: readonly V[]; value: V; onChange: (v: V) => void }) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ flex: 1, flexDirection: 'row', backgroundColor: color.surface, borderRadius: radius.pill, padding: 3 }}>
      {options.map((o) => (
        <Pressable
          key={o}
          accessibilityRole="radio"
          accessibilityState={{ selected: o === value }}
          accessibilityLabel={`${label} ${o}`}
          onPress={() => onChange(o)}
          style={{ flex: 1, minHeight: 38, justifyContent: 'center', alignItems: 'center', borderRadius: radius.pill, backgroundColor: o === value ? color.accentSoft : 'transparent' }}>
          <T variant="caption" numberOfLines={1} style={{ color: o === value ? color.accent : color.textSecondary, fontFamily: font.semibold, textTransform: 'capitalize' }}>
            {o}
          </T>
        </Pressable>
      ))}
    </View>
  );
}

export default function ArtLab() {
  const insets = useSafeAreaInsets();
  const [orbit] = useState(() => new OrbitView());
  const [view, setView] = useState<ArtView>('street');
  const [mood, setMood] = useState<ArtMood>('golden');
  const [count, setCount] = useState<1 | 5 | 10>(1);
  const [clip, setClip] = useState<ArtClip>('walk');
  const [motion, setMotion] = useState<ArtMotion>('made');
  const [outfit, setOutfit] = useState<'jacket' | 'coat' | 'mixed'>('jacket');
  const [tier, setTier] = useState<QualityTier>('medium');
  const [perf, setPerf] = useState<PerfSample | null>(null);
  const [loadMs, setLoadMs] = useState<number | null>(null);
  const [mountedAt] = useState(() => Date.now());
  const [active, setActive] = useState(true);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => setActive(s === 'active'));
    return () => sub.remove();
  }, []);

  const last = useRef<{ n: number; x: number; y: number; d: number } | null>(null);
  const onTouchMove = (e: GestureResponderEvent) => {
    const t = e.nativeEvent.touches;
    const now = { n: t.length, x: t[0].pageX, y: t[0].pageY, d: t.length > 1 ? Math.hypot(t[0].pageX - t[1].pageX, t[0].pageY - t[1].pageY) : 0 };
    const was = last.current;
    last.current = now;
    if (!was || was.n !== now.n) return;
    if (now.n > 1) orbit.zoom(was.d / Math.max(1, now.d));
    else orbit.turn(now.x - was.x, now.y - was.y);
  };

  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <View style={{ flex: 1 }} onTouchMove={onTouchMove} onTouchEnd={() => (last.current = null)}>
        <WorldCanvas
          key={tier}
          renderScale={QUALITY[tier].renderScale}
          shadows={false}
          frameloop={active ? 'always' : 'never'}
          onCreated={({ gl }) => {
            gl.toneMapping = AgXToneMapping;
            gl.toneMappingExposure = 1.1;
          }}>
          <ArtLabScene orbit={orbit} view={view} mood={mood} count={count} clip={clip} motion={motion} outfit={outfit} onSample={setPerf} onLoaded={() => setLoadMs((v) => v ?? Date.now() - mountedAt)} />
        </WorldCanvas>
      </View>

      <View pointerEvents="box-none" style={{ position: 'absolute', top: insets.top + space.sm, left: space.lg, right: space.lg, flexDirection: 'row', justifyContent: 'space-between' }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: color.surface, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="chevron-left" size={20} tint={color.text} />
        </Pressable>
        <View style={{ backgroundColor: color.surface, borderRadius: radius.md, padding: space.sm }}>
          <T variant="label">{perf ? `${perf.fps} fps, worst ${perf.worstMs} ms` : 'Measuring'}</T>
          {perf && <T variant="caption">{`${perf.calls} draw calls, ${(perf.tris / 1000).toFixed(0)}k triangles`}</T>}
          {perf && <T variant="caption">{`${perf.width} x ${perf.height} px, loaded in ${loadMs ?? '...'} ms`}</T>}
        </View>
      </View>

      <View style={{ position: 'absolute', left: space.lg, right: space.lg, bottom: insets.bottom + space.md, gap: space.sm }}>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <Choice
            label="View"
            options={['street', 'people'] as const}
            value={view}
            onChange={(v) => {
              setView(v);
              orbit.reset(v);
            }}
          />
          <Choice label="Light" options={['golden', 'night'] as const} value={mood} onChange={setMood} />
        </View>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <Choice label="People" options={[1, 5, 10] as const} value={count} onChange={setCount} />
          <Choice label="Clip" options={['walk', 'idle', 'sit'] as const} value={clip} onChange={setClip} />
        </View>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <Choice label="Motion" options={['made', 'library'] as const} value={motion} onChange={setMotion} />
        </View>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <Choice label="Outfit" options={['jacket', 'coat', 'mixed'] as const} value={outfit} onChange={setOutfit} />
          <Choice label="Quality" options={['low', 'medium', 'high'] as const} value={tier} onChange={setTier} />
        </View>
      </View>
    </View>
  );
}
