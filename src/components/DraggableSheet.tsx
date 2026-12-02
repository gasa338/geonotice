/**
 * @module components/DraggableSheet
 * @category App components
 */
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Animated, Pressable, StyleSheet, View, type ScrollViewProps, type StyleProp, type ViewStyle } from 'react-native';
import { GestureDetector, ScrollView as GestureScrollView, usePanGesture, type PanGesture } from 'react-native-gesture-handler';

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

/** What {@link SheetScrollView} needs from its sheet. */
interface SheetContextValue {
  pan: PanGesture;
  /** Scrolling is on only when the sheet is at its highest stop (like Instagram). */
  scrollEnabled: boolean;
  onScrollY: (y: number) => void;
}
const SheetContext = createContext<SheetContextValue | null>(null);

/**
 * A bottom sheet the user can **drag up and down anywhere on it** — on the
 * handle, the title or the content — like Instagram's comment sheet:
 *
 * - Below its highest stop, dragging the content moves the sheet.
 * - At the highest stop, the content scrolls; when it is scrolled to the very
 *   top, dragging further down moves the sheet down again.
 * - A quick flick jumps to the next stop; a tap on the handle goes to the next stop.
 *
 * Put scrolling content in {@link SheetScrollView} (not a plain ScrollView),
 * so the sheet and the list work together. Uses react-native-gesture-handler
 * (the root layout wraps the app in `GestureHandlerRootView`).
 */
export function DraggableSheet({ snapPoints, initialSnap, height: externalHeight, header, footer, children, style }: DraggableSheetProps) {
  const { colors, shadows } = useTheme();
  const [ownHeight] = useState(() => new Animated.Value(snapPoints[initialSnap]));
  const height = externalHeight ?? ownHeight;
  /** True while the sheet sits at its highest stop (then the content may scroll). */
  const [atTop, setAtTop] = useState(initialSnap === snapPoints.length - 1);

  // All drag logic is created once. `memory` inside holds values that change while dragging.
  const [sheet] = useState(() => createSheetController(height, snapPoints, initialSnap, setAtTop));

  // If the stops change (screen measured or rotated), stay on the same stop.
  // Compared as text, so a new array with the same numbers changes nothing.
  const snapKey = snapPoints.join(',');
  useEffect(() => {
    sheet.setSnapPoints(snapKey.split(',').map(Number));
  }, [snapKey, sheet]);

  const pan = usePanGesture({
    // Callbacks run in plain JavaScript (they move an Animated.Value).
    disableReanimated: true,
    // Start only on a clear vertical move; sideways moves (horizontal lists) are left alone.
    activeOffsetY: [-8, 8],
    failOffsetX: [-20, 20],
    onActivate: () => sheet.begin(),
    onUpdate: (event) => sheet.move(event.changeY),
    onDeactivate: (event) => sheet.release(event.velocityY),
  });

  return (
    <SheetContext.Provider value={{ pan, scrollEnabled: atTop, onScrollY: sheet.setScrollY }}>
      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.sheet, { height, backgroundColor: colors.surface }, shadows.sheet, style]}>
          <Pressable onPress={sheet.cycle} accessibilityRole="adjustable" accessibilityLabel="Resize" style={styles.handleArea} hitSlop={4}>
            <View style={[styles.handle, { backgroundColor: colors.border }]} />
          </Pressable>
          {header}
          <View style={{ flex: 1 }}>{children}</View>
          {footer}
        </Animated.View>
      </GestureDetector>
    </SheetContext.Provider>
  );
}

/**
 * ScrollView for the inside of a {@link DraggableSheet}. Same props as a
 * normal ScrollView. It scrolls only when the sheet is fully up; otherwise a
 * drag on it moves the sheet.
 */
export function SheetScrollView({ children, onScroll, ...props }: ScrollViewProps & { children?: ReactNode }) {
  const sheet = useContext(SheetContext);
  if (!sheet) return <GestureScrollView {...props}>{children}</GestureScrollView>;
  return (
    <GestureScrollView
      {...props}
      simultaneousWith={sheet.pan}
      scrollEnabled={sheet.scrollEnabled}
      bounces={false}
      overScrollMode="never"
      scrollEventThrottle={16}
      onScroll={(event) => {
        sheet.onScrollY(event.nativeEvent.contentOffset.y);
        onScroll?.(event);
      }}>
      {children}
    </GestureScrollView>
  );
}

/**
 * Creates the drag behaviour of one sheet. Plain function (no React), so it is
 * easy to read: `begin` → `move` (many times) → `release`.
 */
function createSheetController(height: Animated.Value, initialSnaps: number[], initialSnap: number, onTopChange: (atTop: boolean) => void) {
  const memory = {
    snaps: initialSnaps,
    current: initialSnap,
    /** The sheet height right now (Animated.Value cannot be read synchronously). */
    value: initialSnaps[initialSnap],
    /** How far the content is scrolled. */
    scrollY: 0,
    /** Whether the content was scrolled when the drag started (then the list scrolls first). */
    startedScrolled: false,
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
    onTopChange(target === memory.snaps.length - 1);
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
    onTopChange(memory.current === snaps.length - 1);
  }

  function setScrollY(y: number) {
    memory.scrollY = y;
  }

  function begin() {
    height.stopAnimation();
    memory.startedScrolled = memory.scrollY > 1;
    memory.moved = false;
  }

  /** `changeY`: how far the finger moved since the last update (down = positive). */
  function move(changeY: number) {
    const isFullyUp = memory.value >= highest() - 0.5;
    // Fully up and dragging up → the list scrolls, the sheet stays.
    if (isFullyUp && changeY < 0) return;
    // Fully up, list scrolled down, dragging down → the list scrolls back first.
    if (isFullyUp && changeY > 0 && memory.scrollY > 1) return;
    // The list started scrolled: let it reach the top before the sheet moves.
    if (memory.startedScrolled && memory.scrollY > 1) return;

    const next = Math.max(lowest(), Math.min(memory.value - changeY, highest()));
    if (!memory.moved && next < highest()) onTopChange(false); // stop the list while the sheet moves
    memory.moved = true;
    height.setValue(next);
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

  return { cycle, setSnapPoints, setScrollY, begin, move, release };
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
  handleArea: { alignItems: 'center', paddingTop: spacing.sm, paddingBottom: spacing.md },
  handle: { width: 40, height: 5, borderRadius: 3 },
});
