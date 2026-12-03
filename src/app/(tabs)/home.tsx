// Home: the 3D room, with the real wallet, streak and session state around it.
// The room only presents; every action opens an existing screen.
import { router, useIsFocused, usePathname } from 'expo-router';
import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, AppState, Pressable, View, type GestureResponderEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { RoomScene } from '@/components/RoomScene';
import { Button, Coin, FadeIn, Icon, Loading, T, type IconName } from '@/components/ui';
import { useAccount } from '@/lib/account';
import { computeStats, formatMinutes, useSessions } from '@/lib/stats';
import { color, radius, space } from '@/theme/tokens';
import type { SpotId } from '@/world/core/homeLayout';
import { QUALITY } from '@/world/core/quality';
import { invalidate } from '@/world/render/fiber';
import type { Goal } from '@/world/render/WorldAvatar';
import { CameraRig } from '@/world/render/IsoCamera';
import type { PerfSample } from '@/world/render/PerfProbe';
import { RoomLook } from '@/world/render/roomLook';
import { WorldCanvas } from '@/world/render/WorldCanvas';
import { HomeScene } from '@/world/scenes/HomeScene';

/** If 3D can't start on a device, show the 2D room instead of a broken screen. */
class SceneBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error) {
    console.warn('Home 3D scene failed, showing the 2D room:', error.message);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function RoundToggle({ icon, label, on, onPress }: { icon: IconName | 'lamp'; label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: on }}
      onPress={onPress}
      style={({ pressed }) => ({
        width: 46,
        height: 46,
        borderRadius: 23,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: color.surface,
        borderWidth: 1,
        borderColor: on ? color.accent : color.borderStrong,
        transform: [{ scale: pressed ? 0.94 : 1 }],
      })}>
      {icon === 'lamp' ? (
        <Svg width={21} height={21} viewBox="0 0 24 24" fill="none" stroke={on ? color.accent : color.textSecondary} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M8 3h8l4 10H4L8 3zM12 13v8M8 21h8" />
        </Svg>
      ) : (
        <Icon name={icon} size={19} tint={on ? color.accent : color.textSecondary} />
      )}
    </Pressable>
  );
}

const isNightNow = () => {
  const h = new Date().getHours();
  return h < 7 || h >= 17;
};

function greeting() {
  const h = new Date().getHours();
  return h < 5 ? 'Late night' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

export default function Home() {
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  // The town has its own canvas, and only one should be in memory.
  const inTown = usePathname() === '/world';
  const { wallet, equipped, activeSession, catalog } = useAccount();
  const sessions = useSessions();
  const stats = sessions ? computeStats(sessions) : null;

  const [rig] = useState(() => new CameraRig(2.4));
  const [look] = useState(() => new RoomLook());
  const [night, setNight] = useState(isNightNow);
  const [lamps, setLamps] = useState(true);
  const [goal, setGoal] = useState<Goal>({ seq: 0 });
  const [spot, setSpot] = useState<SpotId | null>(null);
  const [touched, setTouched] = useState(false);
  const [ready, setReady] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [appActive, setAppActive] = useState(true);
  const [perf, setPerf] = useState<PerfSample | null>(null);
  const [showPerf, setShowPerf] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduced);
    const motion = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    const app = AppState.addEventListener('change', (s) => setAppActive(s === 'active'));
    return () => {
      motion.remove();
      app.remove();
    };
  }, []);

  // Nothing renders while another screen (such as a focus session) is in front.
  const running = focused && appActive;

  useEffect(() => {
    look.set(night, lamps, equipped?.room_id);
    invalidate();
  }, [look, night, lamps, equipped?.room_id, running]);

  const onFloor = (x: number, z: number) => {
    setTouched(true);
    setSpot(null);
    setGoal((g) => ({ seq: g.seq + 1, to: [x, z] }));
  };
  const onSpot = (id: SpotId) => {
    setTouched(true);
    setSpot(null);
    setGoal((g) => ({ seq: g.seq + 1, spot: id }));
  };
  const onReady = useCallback(() => setReady(true), []);

  // Two fingers zoom and pan; one finger is for tapping the room.
  const pinch = useRef<{ d: number; cx: number; cy: number; zoom: number; px: number; pz: number } | null>(null);
  const onTouchMove = (e: GestureResponderEvent) => {
    const t = e.nativeEvent.touches;
    if (t.length !== 2) {
      pinch.current = null;
      return;
    }
    const d = Math.hypot(t[0].pageX - t[1].pageX, t[0].pageY - t[1].pageY);
    const cx = (t[0].pageX + t[1].pageX) / 2;
    const cy = (t[0].pageY + t[1].pageY) / 2;
    const p = (pinch.current ??= { d, cx, cy, zoom: rig.zoom, px: rig.panX, pz: rig.panZ });
    const zoom = (p.zoom * d) / p.d;
    const k = 0.012 / Math.max(1, zoom);
    const sx = (cx - p.cx) * k;
    const sy = (cy - p.cy) * k;
    rig.set(zoom, p.px - sx - sy, p.pz + sx - sy);
  };

  const roomName = catalog.find((c) => c.item_type === 'room' && c.item_id === equipped?.room_id)?.name ?? 'Your room';

  const info: { title: string; body: string; action?: { label: string; go: () => void } } =
    spot === 'desk'
      ? { title: 'At your desk', body: 'Your book is open. Start whenever you are ready.' }
      : spot === 'shelf'
        ? {
            title: 'Bookcase',
            body: stats?.completed ? `${formatMinutes(stats.totalMinutes)} over ${stats.completed} ${stats.completed === 1 ? 'session' : 'sessions'}.` : 'No finished sessions yet.',
            action: { label: 'See progress', go: () => router.navigate('/progress') },
          }
        : spot === 'dresser'
          ? { title: 'Dresser', body: 'Change your outfit or repaint the walls.', action: { label: 'Open', go: () => router.navigate('/room') } }
          : spot === 'bed'
            ? { title: 'Bedside', body: 'Rest counts too. The desk will still be there.' }
            : spot === 'cat'
              ? { title: 'Sleeping cat', body: 'Fast asleep. Best to study quietly.' }
              : { title: roomName, body: touched ? 'Try the desk, bookcase, dresser, bed or cat.' : 'Tap the floor to walk around, or tap the furniture.' };

  const fallback = (
    <View style={{ flex: 1, justifyContent: 'center', padding: space.xl }}>
      <View style={{ borderRadius: radius.xl, overflow: 'hidden' }}>
        <RoomScene roomId={equipped?.room_id} outfitId={equipped?.outfit_id} />
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <SceneBoundary fallback={fallback}>
        <View
          style={{ flex: 1 }}
          onTouchMove={onTouchMove}
          onTouchEnd={() => {
            pinch.current = null;
          }}>
          {!inTown && <WorldCanvas renderScale={QUALITY.medium.renderScale} shadows={false} frameloop={running ? 'demand' : 'never'}>
            <HomeScene
              rig={rig}
              look={look}
              goal={goal}
              outfitId={equipped?.outfit_id}
              ambient={running && !reduced}
              onFloor={onFloor}
              onSpot={onSpot}
              onArrive={setSpot}
              onReady={onReady}
              insetTop={insets.top + 56}
              insetBottom={170}
              onSample={showPerf ? setPerf : undefined}
            />
          </WorldCanvas>}
        </View>
        {!ready && (
          <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
            <Loading />
          </View>
        )}
      </SceneBoundary>

      <View
        pointerEvents="box-none"
        style={{ position: 'absolute', top: insets.top + space.md, left: space.xl, right: space.xl, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <Pressable disabled={!__DEV__} onLongPress={() => setShowPerf((v) => !v)}>
          <T variant="title">{greeting()}</T>
          {showPerf && perf ? (
            <T variant="caption">{`${perf.fps} fps, worst ${perf.worstMs} ms, ${perf.calls} calls, ${(perf.tris / 1000).toFixed(0)}k tris`}</T>
          ) : null}
        </Pressable>
        <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'center', paddingHorizontal: 14, height: 38, borderRadius: radius.pill, backgroundColor: color.surface, borderWidth: 1, borderColor: color.borderStrong }}>
          <View accessible accessibilityLabel={`${stats?.streak ?? 0} day streak`} style={{ flexDirection: 'row', gap: 5, alignItems: 'center' }}>
            <Icon name="zap" size={14} tint={stats?.streak ? color.accent : color.textSecondary} />
            <T variant="label">{stats?.streak ?? '–'}</T>
          </View>
          <View accessible accessibilityLabel={`${wallet?.balance ?? 0} Focus Coins`}>
            <Coin amount={wallet?.balance ?? '–'} />
          </View>
        </View>
      </View>

      <View pointerEvents="box-none" style={{ position: 'absolute', left: space.lg, right: space.lg, bottom: space.lg, gap: space.md }}>
        <View pointerEvents="box-none" style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <Button title="Go outside" icon="map" size="sm" variant="secondary" onPress={() => router.push('/world')} style={{ minHeight: 46, marginRight: 'auto', borderRadius: radius.pill }} />
          <RoundToggle icon="lamp" label="Lamps" on={lamps} onPress={() => setLamps((v) => !v)} />
          <RoundToggle icon="moon" label="Night" on={night} onPress={() => setNight((v) => !v)} />
        </View>
        <View style={{ backgroundColor: color.surface, borderRadius: radius.xl, borderWidth: 1, borderColor: color.borderStrong, padding: space.lg, gap: space.lg }}>
          <FadeIn key={info.title} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 48 }}>
            <View style={{ flex: 1, gap: 2 }}>
              <T variant="heading">{info.title}</T>
              <T variant="caption">{info.body}</T>
            </View>
            {info.action && <Button title={info.action.label} size="sm" variant="secondary" onPress={info.action.go} />}
          </FadeIn>
          {activeSession ? (
            <Button title="Return to session" icon="arrow-right" onPress={() => router.push(`/session/${activeSession.id}`)} />
          ) : (
            <Button title="Begin a focus session" icon="play" onPress={() => router.push('/setup')} />
          )}
        </View>
      </View>
    </View>
  );
}
