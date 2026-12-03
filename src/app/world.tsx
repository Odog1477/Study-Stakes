// The world: one 3D canvas showing the current place, with the interface over
// it. Presents existing data and opens existing features. Nothing here writes
// to the server.
import { router, useIsFocused, usePathname } from 'expo-router';
import { useCallback, useEffect, useReducer, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, AppState, Pressable, View, type GestureResponderEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Phone } from '@/components/Phone';
import { Choice, Coin, Icon, Loading, Row, T, type IconName } from '@/components/ui';
import { useAccount } from '@/lib/account';
import type { PhoneApp } from '@/lib/phone';
import { computeStats, formatMinutes, useSessions } from '@/lib/stats';
import { color, radius, space, world } from '@/theme/tokens';
import { direct, openingStage } from '@/world/core/director';
import { PLACES, arrival, type PlaceId } from '@/world/core/places';
import { QUALITY } from '@/world/core/quality';
import { invalidate } from '@/world/render/fiber';
import { CameraRig, aim, raise } from '@/world/render/IsoCamera';
import type { PerfSample } from '@/world/render/PerfProbe';
import { RoomLook, SKY } from '@/world/render/roomLook';
import type { Goal } from '@/world/render/WorldAvatar';
import { WorldCanvas } from '@/world/render/WorldCanvas';
import { HomeScene } from '@/world/scenes/HomeScene';
import { TownScene } from '@/world/scenes/TownScene';

const LIGHT = ['Auto', 'Day', 'Night'] as const;
const FILL = { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 } as const;
const ink = { color: world.ink };

const isNightNow = () => {
  const h = new Date().getHours();
  return h < 7 || h >= 17;
};

function Chip({ icon, label, onPress, children }: { icon?: IconName; label: string; onPress?: () => void; children?: ReactNode }) {
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={label}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 44,
        minWidth: 44,
        paddingHorizontal: 14,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: space.sm,
        borderRadius: radius.pill,
        backgroundColor: world.paper,
        transform: [{ scale: pressed ? 0.95 : 1 }],
      })}>
      {icon && <Icon name={icon} size={17} tint={world.ink} />}
      {children}
    </Pressable>
  );
}

export default function World() {
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const inLab = usePathname() === '/world-lab'; // World lab has its own canvas; keep one in memory
  const { wallet, equipped, activeSession } = useAccount();
  const sessions = useSessions();
  const stats = sessions ? computeStats(sessions) : null;

  const [stage, send] = useReducer(direct, openingStage('square', true));
  const [homeRig] = useState(() => new CameraRig(2.4));
  const [townRig] = useState(() => new CameraRig(5));
  const [homeLook] = useState(() => new RoomLook());
  const [townLook] = useState(() => new RoomLook(SKY));
  const [goal, setGoal] = useState<Goal>({ seq: 0 });
  const [spot, setSpot] = useState<string | null>(null);
  const [phone, setPhone] = useState(false);
  /** The app the phone opens on, or null for its home screen. */
  const [phoneApp, setPhoneApp] = useState<PhoneApp | null>(null);
  const [light, setLight] = useState<(typeof LIGHT)[number]>('Auto');
  const [reduced, setReduced] = useState<boolean | null>(null);
  const [appActive, setAppActive] = useState(true);
  const [perf, setPerf] = useState<PerfSample | null>(null);
  const [showPerf, setShowPerf] = useState(false);
  const [cover] = useState(() => new Animated.Value(1));
  /** Where the avatar is in the square, and how close the camera should be. */
  const follow = useRef({ x: 0, z: 0, zoom: 2.9 });

  const { place, phase, from } = stage;
  const exploring = phase === 'exploring';
  const running = focused && appActive;
  const night = light === 'Auto' ? isNightNow() : light === 'Night';

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduced, () => setReduced(false));
    const motion = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    const app = AppState.addEventListener('change', (s) => setAppActive(s === 'active'));
    return () => {
      motion.remove();
      app.remove();
    };
  }, []);

  useEffect(() => {
    homeLook.set(night, true, equipped?.room_id);
    townLook.set(night, true);
    invalidate();
  }, [homeLook, townLook, night, equipped?.room_id, running]);

  // The cover hides loading: it closes when leaving and opens once a place is drawn.
  useEffect(() => {
    const shut = phase === 'leaving' || phase === 'loading';
    const fade = Animated.timing(cover, { toValue: shut ? 1 : 0, duration: shut ? 380 : 620, useNativeDriver: true });
    fade.start(({ finished }) => {
      if (finished && phase === 'leaving') send({ type: 'covered' });
    });
    return () => fade.stop();
  }, [phase, cover]);

  // Opening shot: hold the whole island, then ease down to the avatar.
  useEffect(() => {
    if (phase !== 'intro') return;
    if (reduced) {
      send({ type: 'introDone' });
      return;
    }
    const f = follow.current;
    const dive = setTimeout(() => aim(townRig, f.x, f.z, f.zoom, 1.35), 1300);
    const end = setTimeout(() => send({ type: 'introDone' }), 4600);
    return () => {
      clearTimeout(dive);
      clearTimeout(end);
    };
  }, [phase, reduced, townRig]);

  // Keep the avatar visible above the open phone.
  useEffect(() => {
    raise(place === 'home' ? homeRig : townRig, phone ? 200 : 0);
  }, [place, phone, homeRig, townRig]);

  // In the square the camera keeps to the avatar, and leans in for doors and the phone.
  useEffect(() => {
    if (place !== 'square' || (phase !== 'exploring' && phase !== 'leaving')) return;
    const f = follow.current;
    aim(townRig, f.x, f.z, f.zoom * (phase === 'leaving' ? 1.7 : phone ? 1.35 : 1), reduced ? 30 : 4.5);
  }, [place, phase, phone, reduced, townRig]);

  const onMove = useCallback(
    (x: number, z: number) => {
      const f = follow.current;
      if (Math.abs(f.x - x) < 0.001 && Math.abs(f.z - z) < 0.001) return;
      f.x = x;
      f.z = z;
      if (phase === 'exploring') aim(townRig, x, z, townRig.zoom, reduced ? 30 : 4.5);
    },
    [townRig, phase, reduced],
  );
  const onReady = useCallback(() => send({ type: 'ready' }), [send]);

  // A new place starts a new avatar, so old walking goals must not carry over.
  const [goalPlace, setGoalPlace] = useState(place);
  if (goalPlace !== place) {
    setGoalPlace(place);
    setGoal({ seq: 0 });
  }

  function walk(next: Omit<Goal, 'seq'>) {
    if (!exploring) return;
    setSpot(null);
    setGoal((g) => ({ seq: g.seq + 1, ...next }));
  }
  function travel(to: PlaceId) {
    setPhone(false);
    setSpot(null);
    send({ type: 'travel', to });
  }
  function onArrive(id: string | null) {
    const door = id ? PLACES[place].doors[id] : undefined;
    if (door) travel(door);
    else setSpot(id);
  }
  function openPhone(app: PhoneApp | null) {
    setPhoneApp(app);
    setPhone(true);
  }
  function focus() {
    setPhone(false);
    if (activeSession) router.push(`/session/${activeSession.id}`);
    else router.push('/setup');
  }

  const pinch = useRef<{ d: number; zoom: number } | null>(null);
  const onTouchMove = (e: GestureResponderEvent) => {
    const t = e.nativeEvent.touches;
    if (t.length !== 2 || !exploring) return;
    const d = Math.hypot(t[0].pageX - t[1].pageX, t[0].pageY - t[1].pageY);
    const f = follow.current;
    const p = (pinch.current ??= { d, zoom: place === 'home' ? homeRig.zoom : f.zoom });
    const zoom = (p.zoom * d) / p.d;
    if (place === 'home') {
      homeRig.set(zoom);
      return;
    }
    f.zoom = Math.min(4.5, Math.max(1, zoom));
    aim(townRig, f.x, f.z, f.zoom, 12);
  };

  const studyLabel = activeSession ? 'Return to session' : 'Study here';
  const streak = stats?.streak ?? 0;
  const CARDS: Record<string, { title: string; body: string; study?: boolean; app?: [PhoneApp, string] }> = {
    library: { title: 'Library', body: 'Choose a length and a stake, then settle in.', study: true },
    tree: { title: 'Lantern tree', body: streak ? `Your streak is ${streak} ${streak === 1 ? 'day' : 'days'}.` : 'Finish a session today to start a streak.' },
    board: {
      title: 'Notice board',
      body: stats?.completed ? `${formatMinutes(stats.totalMinutes)} over ${stats.completed} ${stats.completed === 1 ? 'session' : 'sessions'}.` : 'No finished sessions yet.',
      app: ['progress', 'See progress'],
    },
    desk: { title: 'Your desk', body: 'Your book is open.', study: true },
    shelf: { title: 'Bookcase', body: 'Everything you have finished.', app: ['progress', 'See progress'] },
    dresser: { title: 'Dresser', body: 'Outfits and wall colours.', app: ['room', 'Open wardrobe'] },
    bed: { title: 'Bedside', body: 'Rest counts too.' },
    cat: { title: 'Sleeping cat', body: 'Fast asleep.' },
  };
  const card = spot ? CARDS[spot] : null;

  const shared = {
    goal,
    outfitId: equipped?.outfit_id,
    ambient: running && !reduced && !phone,
    phone,
    insetTop: insets.top + 60,
    insetBottom: insets.bottom + 90,
    onFloor: (x: number, z: number) => walk({ to: [x, z] }),
    onSpot: (id: string) => walk({ spot: id }),
    onArrive,
    onReady,
    onSample: showPerf ? setPerf : undefined,
  };

  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <View
        style={{ flex: 1 }}
        onTouchMove={onTouchMove}
        onTouchEnd={() => {
          pinch.current = null;
        }}>
        {reduced !== null && !inLab && (
          <WorldCanvas renderScale={QUALITY.medium.renderScale} shadows={false} frameloop={running ? 'demand' : 'never'}>
            {place === 'square' ? (
              <TownScene key="square" rig={townRig} look={townLook} start={arrival('square', from)} onMove={onMove} {...shared} />
            ) : (
              <HomeScene key="home" rig={homeRig} look={homeLook} {...shared} />
            )}
          </WorldCanvas>
        )}
      </View>

      {phase === 'intro' && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Skip the opening"
          onPress={() => send({ type: 'introDone' })}
          style={[FILL, { justifyContent: 'flex-end', alignItems: 'center', paddingBottom: insets.bottom + space.xxl }]}>
          <T variant="label">Tap to skip</T>
        </Pressable>
      )}

      {exploring && (
        <>
          <View pointerEvents="box-none" style={{ position: 'absolute', top: insets.top + space.sm, left: space.lg, right: space.lg, flexDirection: 'row', justifyContent: 'space-between' }}>
            <View pointerEvents="box-none" style={{ flexDirection: 'row', gap: space.sm }}>
              <Chip icon="chevron-left" label="Leave the town" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
              <Pressable disabled={!__DEV__} onLongPress={() => setShowPerf((v) => !v)} style={{ justifyContent: 'center', minHeight: 44, paddingHorizontal: 16, borderRadius: radius.pill, backgroundColor: world.paper }}>
                <T variant="heading" style={ink}>{PLACES[place].name}</T>
                {showPerf && perf ? <T variant="caption" style={ink}>{`${perf.fps} fps, worst ${perf.worstMs} ms, ${perf.calls} calls, ${(perf.tris / 1000).toFixed(0)}k tris`}</T> : null}
              </Pressable>
            </View>
            <Chip label={`${wallet?.balance ?? 0} Focus Coins`}>
              <Coin amount={wallet?.balance ?? '–'} tint={world.ink} />
            </Chip>
          </View>

          {!phone && <View pointerEvents="box-none" style={{ position: 'absolute', left: space.lg, right: space.lg, bottom: insets.bottom + space.md, gap: space.md, alignSelf: 'center', maxWidth: 560, marginHorizontal: 'auto' }}>
            {card && (
              <View accessibilityLiveRegion="polite" style={{ backgroundColor: world.paper, borderRadius: radius.xl, paddingVertical: space.md, paddingHorizontal: space.xl, flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                <View style={{ flex: 1, gap: 2 }}>
                <T variant="heading" style={ink}>{card.title}</T>
                <T variant="caption" style={ink}>{card.body}</T>
                </View>
                {card.app && (
                  <Pressable accessibilityRole="button" onPress={() => openPhone(card.app![0])} style={({ pressed }) => ({ minHeight: 44, paddingHorizontal: space.lg, justifyContent: 'center', borderRadius: radius.pill, backgroundColor: world.shell, opacity: pressed ? 0.8 : 1 })}>
                    <T variant="label" style={ink}>{card.app[1]}</T>
                  </Pressable>
                )}
              </View>
            )}
            <View pointerEvents="box-none" style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center' }}>
              {place === 'home' && (
                <Chip icon="log-out" label="Go outside" onPress={() => travel('square')}>
                  <T variant="label" style={ink}>Outside</T>
                </Chip>
              )}
              <Pressable
                accessibilityRole="button"
                onPress={focus}
                style={({ pressed }) => ({ flex: 1, minHeight: 56, borderRadius: radius.pill, backgroundColor: color.accent, flexDirection: 'row', gap: space.sm, alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? 0.98 : 1 }] })}>
                <Icon name={activeSession ? 'arrow-right' : 'play'} size={17} tint={color.accentText} />
                <T variant="label" style={{ color: color.accentText, fontSize: 15 }}>{card?.study || activeSession ? studyLabel : 'Focus'}</T>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Phone"
                onPress={() => openPhone(null)}
                style={({ pressed }) => ({ width: 56, height: 56, borderRadius: radius.lg, backgroundColor: world.shell, alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? 0.94 : 1 }] })}>
                <Icon name="smartphone" size={24} tint={world.ink} />
              </Pressable>
            </View>
          </View>}
        </>
      )}

      <Phone
        open={phone}
        initial={phoneApp}
        onClose={() => setPhone(false)}
        onFocus={focus}
        reduced={!!reduced}
        map={
          <>
            <T variant="title">Map</T>
            <T variant="caption">Go straight there, no walking needed.</T>
            <View>
              <Row icon="sun" title="Lantern Square" subtitle={place === 'square' ? 'You are here' : 'Town centre'} onPress={place === 'square' ? undefined : () => travel('square')} />
              <Row icon="home" title="Home" subtitle={place === 'home' ? 'You are here' : 'Your room'} onPress={place === 'home' ? undefined : () => travel('home')} />
              <Row icon="book-open" title="Library" subtitle="Start a focus session" onPress={focus} last />
            </View>
          </>
        }
        footer={
          <View style={{ gap: space.sm }}>
            <T variant="caption">Time of day</T>
            <Choice options={LIGHT} value={light} onChange={setLight} equal />
          </View>
        }
      />

      <Animated.View pointerEvents="none" style={[FILL, { opacity: cover, backgroundColor: color.bg }]}>
        {phase === 'loading' && <Loading />}
      </Animated.View>
    </View>
  );
}
