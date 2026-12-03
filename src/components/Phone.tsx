// The phone the avatar carries. Its apps are the app's existing screens, so
// every feature works here without being rewritten.
import { useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react';
import { Animated, BackHandler, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Profile from '@/app/(tabs)/profile';
import Progress from '@/app/(tabs)/progress';
import Room from '@/app/(tabs)/room';
import Shop from '@/app/shop';
import { Icon, T, type IconName } from '@/components/ui';
import { PhoneContext, type PhoneApp } from '@/lib/phone';
import { color, radius, space, world } from '@/theme/tokens';

const APPS: { id: PhoneApp | 'focus'; label: string; icon: IconName; tint: string }[] = [
  { id: 'focus', label: 'Focus', icon: 'target', tint: world.apps.lantern },
  { id: 'map', label: 'Map', icon: 'map', tint: world.apps.mist },
  { id: 'room', label: 'Wardrobe', icon: 'scissors', tint: world.apps.rose },
  { id: 'shop', label: 'Shop', icon: 'shopping-bag', tint: world.apps.lavender },
  { id: 'progress', label: 'Progress', icon: 'bar-chart-2', tint: world.apps.moss },
  { id: 'profile', label: 'Account', icon: 'user', tint: world.apps.sand },
];

const SCREENS: Record<Exclude<PhoneApp, 'map' | 'shop'>, ComponentType> = { progress: Progress, room: Room, profile: Profile };

const FILL = { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 } as const;

interface Props {
  open: boolean;
  /** Which half of the shop to show first. */
  shopTab?: 'Rooms' | 'Outfits';
  /** App to show first, or null for the phone's home screen. */
  initial: PhoneApp | null;
  onClose: () => void;
  onFocus: () => void;
  /** The map app, supplied by the world because it knows the places. */
  map: ReactNode;
  /** Controls shown under the apps. */
  footer?: ReactNode;
  reduced: boolean;
}

export function Phone(props: Props) {
  const { open } = props;
  // Stays mounted until the closing animation ends.
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);
  return mounted ? <Handset {...props} onClosed={() => setMounted(false)} /> : null;
}

function Handset({ open, shopTab, initial, onClose, onClosed, onFocus, map, footer, reduced }: Props & { onClosed: () => void }) {
  const insets = useSafeAreaInsets();
  const [app, setApp] = useState<PhoneApp | null>(initial);
  const [rise] = useState(() => new Animated.Value(0));
  const closed = useRef(onClosed);
  useEffect(() => {
    closed.current = onClosed;
  });

  useEffect(() => {
    const move = reduced
      ? Animated.timing(rise, { toValue: open ? 1 : 0, duration: 120, useNativeDriver: true })
      : Animated.spring(rise, { toValue: open ? 1 : 0, damping: 22, stiffness: 210, overshootClamping: !open, useNativeDriver: true });
    move.start(({ finished }) => {
      if (finished && !open) closed.current();
    });
    return () => move.stop();
  }, [open, reduced, rise]);

  // Android back: leave the app, then put the phone away.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (app) setApp(null);
      else onClose();
      return true;
    });
    return () => sub.remove();
  }, [app, onClose]);

  const now = new Date();
  const Screen = app && app !== 'map' && app !== 'shop' ? SCREENS[app] : null;

  return (
    <View accessibilityViewIsModal pointerEvents={open ? 'auto' : 'none'} style={FILL}>
      <Animated.View style={[FILL, { backgroundColor: world.scrim, opacity: rise }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Put the phone away" onPress={onClose} style={{ flex: 1 }} />
      </Animated.View>
      <View pointerEvents="box-none" style={[FILL, { top: insets.top + space.md, bottom: insets.bottom + space.md, paddingHorizontal: space.lg, alignItems: 'center', justifyContent: 'flex-end' }]}>
        <Animated.View
          style={{
            width: '100%',
            maxWidth: 440,
            height: app ? '100%' : undefined,
            backgroundColor: world.shell,
            borderRadius: 44,
            padding: 9,
            opacity: reduced ? rise : 1,
            transform: [{ translateY: reduced ? 0 : rise.interpolate({ inputRange: [0, 1], outputRange: [700, 0] }) }],
          }}>
          <View style={{ flex: app ? 1 : undefined, backgroundColor: color.bg, borderRadius: 36, overflow: 'hidden' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.xl, paddingTop: space.md, minHeight: 56 }}>
              {app ? (
                <Pressable accessibilityRole="button" accessibilityLabel="All apps" hitSlop={10} onPress={() => setApp(null)} style={{ flexDirection: 'row', gap: 8, alignItems: 'center', minHeight: 44 }}>
                  <Icon name="grid" size={17} tint={color.accent} />
                  <T variant="label">Apps</T>
                </Pressable>
              ) : (
                <T variant="caption">{now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</T>
              )}
              <Pressable accessibilityRole="button" accessibilityLabel="Close phone" hitSlop={6} onPress={onClose} style={{ width: 44, height: 44, alignItems: 'flex-end', justifyContent: 'center' }}>
                <Icon name="x" size={20} tint={color.text} />
              </Pressable>
            </View>

            {app ? (
              <View style={{ flex: 1 }}>
                <PhoneContext.Provider value={setApp}>
                  {app === 'shop' ? <Shop start={shopTab} /> : Screen ? <Screen /> : <ScrollView contentContainerStyle={{ padding: space.xl, gap: space.md }}>{map}</ScrollView>}
                </PhoneContext.Provider>
              </View>
            ) : (
              <View style={{ paddingHorizontal: space.xl, paddingBottom: space.xl, gap: space.xl }}>
                <T variant="timer" style={{ fontSize: 52, lineHeight: 58 }}>
                  {now.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}
                </T>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: space.lg }}>
                  {APPS.map((a) => (
                    <Pressable
                      key={a.id}
                      accessibilityRole="button"
                      accessibilityLabel={a.label}
                      onPress={() => (a.id === 'focus' ? onFocus() : setApp(a.id))}
                      style={({ pressed }) => ({ width: '33.33%', alignItems: 'center', gap: space.sm, transform: [{ scale: pressed ? 0.94 : 1 }] })}>
                      <View style={{ width: 64, height: 64, borderRadius: radius.lg, backgroundColor: a.tint, alignItems: 'center', justifyContent: 'center' }}>
                        <Icon name={a.icon} size={26} tint={world.ink} />
                      </View>
                      <T variant="caption" style={{ color: color.text }}>
                        {a.label}
                      </T>
                    </Pressable>
                  ))}
                </View>
                {footer}
              </View>
            )}
          </View>
        </Animated.View>
      </View>
    </View>
  );
}
