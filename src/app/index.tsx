// The world: one 3D canvas showing the current place, with the interface over
// it. Presents existing data and opens existing features. Nothing here writes
// to the server.
import { router, useFocusEffect, useIsFocused, usePathname } from 'expo-router';
import { useCallback, useEffect, useReducer, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, AppState, Pressable, View, type GestureResponderEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Phone } from '@/components/Phone';
import { Choice, Coin, Icon, Loading, Row, T, type IconName } from '@/components/ui';
import { useAccount } from '@/lib/account';
import { useAuth } from '@/lib/auth';
import type { PhoneApp } from '@/lib/phone';
import { computeStats, formatMinutes, useSessions } from '@/lib/stats';
import { color, radius, space, world } from '@/theme/tokens';
import { direct, openingStage } from '@/world/core/director';
import { PLACES, arrival, type PlaceId } from '@/world/core/places';
import { districtAt } from '@/world/core/townLayout';
import { QUALITY } from '@/world/core/quality';
import { invalidate } from '@/world/render/fiber';
import { CameraRig, aim, raise } from '@/world/render/IsoCamera';
import type { PerfSample } from '@/world/render/PerfProbe';
import { RoomLook } from '@/world/render/roomLook';
import { TownLook } from '@/world/render/townLook';
import type { Goal } from '@/world/render/WorldAvatar';
import { WorldCanvas } from '@/world/render/WorldCanvas';
import { HomeScene } from '@/world/scenes/HomeScene';
import { TownScene } from '@/world/scenes/TownScene';

const LIGHT = ['Auto', 'Day', 'Night'] as const;
const FILL = { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 } as const;
const ink = { color: world.ink };
/** Place name set straight on the scene; the shadow keeps it readable in daylight. */
const sign = { color: color.text, textShadowColor: 'rgba(31,24,20,0.65)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 7 };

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

const MAP: [string, IconName, string, string][] = [
  ['library', 'book-open', 'Library', 'Library Hill'],
  ['cafe', 'coffee', 'Corner café', 'Lantern Square'],
  ['hall', 'bar-chart-2', 'Town hall', 'Your progress'],
  ['tree', 'sun', 'Lantern tree', 'Your streak'],
  ['furniture', 'package', 'Furniture shop', 'Rooms'],
  ['tailor', 'scissors', 'Tailor', 'Outfits'],
];

export default function World() {
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  // Only one canvas in memory: these screens have their own.
  const path = usePathname();
  const otherCanvas = path === '/world-lab' || path === '/art-lab' || path === '/home';
  const { session } = useAuth();
  const { wallet, equipped, activeSession } = useAccount();
  const sessions = useSessions();
  const stats = sessions ? computeStats(sessions) : null;

  const [stage, send] = useReducer(direct, openingStage('square', true));
  const [homeRig] = useState(() => new CameraRig(2.4));
  const [townRig] = useState(() => new CameraRig(5));
  const [homeLook] = useState(() => new RoomLook());
  const [townLook] = useState(() => new TownLook());
  const [goal, setGoal] = useState<Goal>({ seq: 0 });
  const [district, setDistrict] = useState('Lantern Square');
  const [shopTab, setShopTab] = useState<'Rooms' | 'Outfits'>('Rooms');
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
  const follow = useRef({ x: 0, z: 0, zoom: 1 });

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

  // Opening shot: the whole hill, then ease down to the avatar.
  useEffect(() => {
    if (phase !== 'intro') return;
    if (reduced) {
      send({ type: 'introDone' });
      return;
    }
    const f = follow.current;
    aim(townRig, -9, -9, 0.5, 30);
    const dive = setTimeout(() => aim(townRig, f.x, f.z, f.zoom, 1.25), 1500);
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
    aim(townRig, f.x, f.z, f.zoom * (phase === 'leaving' ? 1.5 : phone ? 1.25 : 1), reduced ? 30 : 4.5);
  }, [place, phase, phone, reduced, townRig]);

  const onMove = useCallback(
    (x: number, z: number) => {
      const f = follow.current;
      if (Math.abs(f.x - x) < 0.001 && Math.abs(f.z - z) < 0.001) return;
      f.x = x;
      f.z = z;
      setDistrict(districtAt(x, z));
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
  /** From the map: appear outside a place in town, whichever place we are in. */
  function go(id: string) {
    setPhone(false);
    setSpot(null);
    setGoal((g) => ({ seq: g.seq + 1, spot: id, warp: true }));
  }
  // Leaving for another screen puts the phone away, so coming back shows the town.
  useFocusEffect(useCallback(() => () => setPhone(false), [setPhone]));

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
    f.zoom = Math.min(2, Math.max(0.6, zoom));
    aim(townRig, f.x, f.z, f.zoom, 12);
  };

  const studyLabel = activeSession ? 'Return to session' : 'Study here';
  const streak = stats?.streak ?? 0;
  const CARDS: Record<string, { title: string; body: string; study?: boolean; app?: [PhoneApp, string]; shop?: 'Rooms' | 'Outfits' }> = {
    library: { title: 'Library', body: 'Choose a length and a stake, then settle in.', study: true },
    cafe: { title: 'Corner café', body: 'A table by the window, if you like some company.', study: true },
    tree: { title: 'Lantern tree', body: streak ? `Your streak is ${streak} ${streak === 1 ? 'day' : 'days'}.` : 'Finish a session today to start a streak.' },
    hall: {
      title: 'Town hall',
      body: stats?.completed ? `${formatMinutes(stats.totalMinutes)} over ${stats.completed} ${stats.completed === 1 ? 'session' : 'sessions'}.` : 'No finished sessions yet.',
      app: ['progress', 'See progress'],
    },
    furniture: { title: 'Furniture shop', body: 'New rooms for your home.', app: ['shop', 'Go in'], shop: 'Rooms' },
    tailor: { title: 'Tailor', body: 'Outfits, made to fit you.', app: ['shop', 'Go in'], shop: 'Outfits' },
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
        {reduced !== null && !otherCanvas && (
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
          <View pointerEvents="box-none" style={{ position: 'absolute', top: insets.top + space.sm, left: space.lg, right: space.lg, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <Pressable disabled={!__DEV__} onLongPress={() => setShowPerf((v) => !v)} style={{ justifyContent: 'center', minHeight: 44 }}>
              <T variant="heading" style={sign}>{place === 'square' ? district : PLACES[place].name}</T>
              {showPerf && perf ? <T variant="caption" style={sign}>{`${perf.fps} fps, worst ${perf.worstMs} ms, ${perf.calls} calls, ${(perf.tris / 1000).toFixed(0)}k tris`}</T> : null}
            </Pressable>
            <View pointerEvents="box-none" style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              {/* Developer shortcut to the new art. Not in release builds. */}
              {__DEV__ && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Art lab, developer test of the new art"
                  onPress={() => router.push('/art-lab')}
                  style={({ pressed }) => ({ minHeight: 44, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: space.xs, borderRadius: radius.pill, backgroundColor: world.paper, opacity: pressed ? 0.8 : 1 })}>
                  <Icon name="image" size={16} tint={world.ink} />
                  <T variant="label" style={{ color: world.ink }}>Art lab</T>
                </Pressable>
              )}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Account, ${wallet?.balance ?? 0} Focus Coins`}
                onPress={() => openPhone('profile')}
                style={({ pressed }) => ({ minHeight: 44, paddingLeft: 14, paddingRight: 5, flexDirection: 'row', alignItems: 'center', gap: space.md, borderRadius: radius.pill, backgroundColor: world.paper, transform: [{ scale: pressed ? 0.95 : 1 }] })}>
                <Coin amount={wallet?.balance ?? '–'} tint={world.ink} />
                <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: world.shell, alignItems: 'center', justifyContent: 'center' }}>
                  <T variant="label">{(session?.user.email ?? '?')[0].toUpperCase()}</T>
                </View>
              </Pressable>
            </View>
          </View>

          {!phone && (
            <View pointerEvents="box-none" style={{ position: 'absolute', left: space.lg, right: space.lg, bottom: insets.bottom + space.md, gap: space.md, alignItems: 'flex-end' }}>
              {card && (
                <View accessibilityLiveRegion="polite" style={{ width: '100%', maxWidth: 460, backgroundColor: world.paper, borderRadius: radius.lg, paddingVertical: space.md, paddingLeft: space.lg, paddingRight: space.md, flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <T variant="heading" style={ink}>{card.title}</T>
                    <T variant="caption" style={ink}>{card.body}</T>
                  </View>
                  {(card.app || card.study) && (
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => {
                        if (!card.app) return focus();
                        if (card.shop) setShopTab(card.shop);
                        openPhone(card.app[0]);
                      }}
                      style={({ pressed }) => ({ minHeight: 44, paddingHorizontal: space.lg, justifyContent: 'center', borderRadius: radius.pill, backgroundColor: card.study ? color.accent : world.shell, opacity: pressed ? 0.8 : 1 })}>
                      <T variant="label" style={{ color: card.study ? color.accentText : color.text }}>{card.app ? card.app[1] : studyLabel}</T>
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
                  style={({ pressed }) => ({ height: 54, paddingHorizontal: space.lg, borderRadius: radius.pill, backgroundColor: color.accent, flexDirection: 'row', gap: space.sm, alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? 0.96 : 1 }] })}>
                  <Icon name={activeSession ? 'arrow-right' : 'book-open'} size={18} tint={color.accentText} />
                  <T variant="label" style={{ color: color.accentText, fontSize: 15 }}>{activeSession ? 'Return to session' : 'Focus'}</T>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Phone"
                  onPress={() => openPhone(null)}
                  style={({ pressed }) => ({ width: 54, height: 54, borderRadius: 18, backgroundColor: world.shell, alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? 0.94 : 1 }] })}>
                  <Icon name="smartphone" size={23} tint={color.text} />
                </Pressable>
              </View>
            </View>
          )}
        </>
      )}

      <Phone
        open={phone}
        initial={phoneApp}
        shopTab={shopTab}
        onClose={() => setPhone(false)}
        onFocus={focus}
        reduced={!!reduced}
        map={
          <>
            <T variant="title">Map</T>
            <T variant="caption">Go straight there, no walking needed.</T>
            <View>
              {place === 'square' ? (
                MAP.map(([id, icon, title, subtitle]) => <Row key={id} icon={icon} title={title} subtitle={subtitle} onPress={() => go(id)} />)
              ) : (
                <Row icon="sun" title="Lantern Square" subtitle="Go outside to reach the rest of town" onPress={() => travel('square')} />
              )}
              <Row icon="home" title="Home" subtitle={place === 'home' ? 'You are here' : 'Lamplight Lane'} onPress={place === 'home' ? undefined : () => travel('home')} last />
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
