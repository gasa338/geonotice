/**
 * @module components/DraggableSheet
 * @category App components
 */
import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, View, type ScrollViewProps, type StyleProp, type ViewStyle } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';

import { radius, spacing, useTheme } from '@/theme';

/** Props of {@link DraggableSheet}. */
export interface DraggableSheetProps {
  /**
   * Heights (in points) where the sheet stops, from low to high,
   * e.g. `[200, 420, 760]` = small · middle · almost full screen.
   */
  snapPoints: number[];
  /** Which snap point to start at (index into `snapPoints`). */
  initialSnap: number;
  /**
   * Optional animated value the sheet keeps equal to its height. Pass one to
   * move other things with the sheet (e.g. buttons that sit on top of it).
   */
  height?: Animated.Value;
  /** Content of the area under the handle (e.g. the title row). */
  header?: ReactNode;
  /** Fixed bar at the bottom of the sheet (e.g. "Save zone"). */
  footer?: ReactNode;
  /** The content. Use {@link SheetScrollView} for scrolling content. */
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}

/** How fast a flick must be to jump to the next stop (points per second). */
const FLICK_SPEED = 500;

/**
 * A bottom sheet with three stops (low · middle · high).
 *
 * **How it moves (simple and predictable):**
 * - Drag the **top of the sheet** — the handle and the header — up or down.
 *   A quick flick jumps to the next stop; a tap on the handle walks through the stops.
 * - The **content always scrolls** on its own, at every stop. It never fights
 *   with the sheet, so scrolling can never get "stuck".
 *
 * (Earlier the content also dragged the sheet, Instagram-style. Two gestures on
 * the same finger sometimes locked each other — this version avoids that.)
 */
export function DraggableSheet({ snapPoints, initialSnap, height: externalHeight, header, footer, children, style }: DraggableSheetProps) {
  const { colors, shadows } = useTheme();
  const [ownHeight] = useState(() => new Animated.Value(snapPoints[initialSnap]));
  const height = externalHeight ?? ownHeight;

  // All drag logic is created once. `memory` inside holds values that change while dragging.
  const [sheet] = useState(() => createSheetController(height, snapPoints, initialSnap));

  // If the stops change (screen measured or rotated), stay on the same stop.
  // Compared as text, so a new array with the same numbers changes nothing.
  const snapKey = snapPoints.join(',');
  useEffect(() => {
    sheet.setSnapPoints(snapKey.split(',').map(Number));
  }, [snapKey, sheet]);

  const pan = usePanGesture({
    // Callbacks run in plain JavaScript (they move an Animated.Value).
    disableReanimated: true,
    activeOffsetY: [-4, 4],
    onActivate: () => sheet.begin(),
    onUpdate: (event) => sheet.move(event.changeY),
    onDeactivate: (event) => sheet.release(event.velocityY),
  });

  return (
    <Animated.View style={[styles.sheet, { height, backgroundColor: colors.surface }, shadows.sheet, style]}>
      {/* The grab area: handle + header. Only this part drags the sheet. */}
      <GestureDetector gesture={pan}>
        <View>
          <Pressable onPress={sheet.cycle} accessibilityRole="adjustable" accessibilityLabel="Resize" style={styles.handleArea}>
            <View style={[styles.handle, { backgroundColor: colors.border }]} />
          </Pressable>
          {header}
        </View>
      </GestureDetector>
      <View style={{ flex: 1 }}>{children}</View>
      {footer}
    </Animated.View>
  );
}

/**
 * ScrollView for the inside of a {@link DraggableSheet}. Same props as a
 * normal ScrollView; it always scrolls (the sheet is moved by its top).
 */
export function SheetScrollView({ children, ...props }: ScrollViewProps & { children?: ReactNode }) {
  return (
    <ScrollView overScrollMode="never" {...props}>
      {children}
    </ScrollView>
  );
}

/**
 * Creates the drag behaviour of one sheet. Plain function (no React), so it is
 * easy to read: `begin` → `move` (many times) → `release`.
 */
function createSheetController(height: Animated.Value, initialSnaps: number[], initialSnap: number) {
  const memory = {
    snaps: initialSnaps,
    current: initialSnap,
    /** The sheet height right now (Animated.Value cannot be read synchronously). */
    value: initialSnaps[initialSnap],
    /** Whether this drag moved the sheet (if not, the list was scrolled — nothing to snap). */
    moved: false,
  };

  height.addListener(({ value }) => {
    memory.value = value;
  });

  const lowest = () => memory.snaps[0];
  const highest = () => memory.snaps[memory.snaps.length - 1];

  /** Animates to one stop. */
  function snapTo(index: number) {
    const target = Math.max(0, Math.min(index, memory.snaps.length - 1));
    memory.current = target;
    Animated.spring(height, { toValue: memory.snaps[target], useNativeDriver: false, bounciness: 4, speed: 14 }).start();
  }

  /** Tapping the handle walks through the stops (back to the first after the last). */
  function cycle() {
    snapTo(memory.current >= memory.snaps.length - 1 ? 0 : memory.current + 1);
  }

  function setSnapPoints(snaps: number[]) {
    memory.snaps = snaps;
    memory.current = Math.min(memory.current, snaps.length - 1);
    height.setValue(snaps[memory.current]);
  }

  function begin() {
    height.stopAnimation();
    memory.moved = false;
  }

  /** `changeY`: how far the finger moved since the last update (down = positive). */
  function move(changeY: number) {
    memory.moved = true;
    height.setValue(Math.max(lowest(), Math.min(memory.value - changeY, highest())));
  }

  /** Finger lifted: go to the nearest stop (a quick flick moves one stop). */
  function release(velocityY: number) {
    if (!memory.moved) return;
    let nearest = 0;
    memory.snaps.forEach((snap, index) => {
      if (Math.abs(snap - memory.value) < Math.abs(memory.snaps[nearest] - memory.value)) nearest = index;
    });
    // A quick short flick still moves at least one stop.
    if (nearest === memory.current && velocityY < -FLICK_SPEED) nearest = memory.current + 1;
    if (nearest === memory.current && velocityY > FLICK_SPEED) nearest = memory.current - 1;
    snapTo(nearest);
  }

  return { cycle, setSnapPoints, begin, move, release };
}

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    overflow: 'hidden',
  },
  // Tall, full-width grab area so the sheet is easy to catch.
  handleArea: { alignItems: 'center', paddingTop: spacing.md, paddingBottom: spacing.lg },
  handle: { width: 36, height: 4, borderRadius: 2 },
});
