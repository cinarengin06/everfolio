import { useMemo, useRef } from "react";
import { PanResponder, Platform } from "react-native";

export function useEdgeBack(enabled: boolean, goBack: () => void) {
  const latest = useRef({ enabled, goBack });
  latest.current = { enabled, goBack };

  const responder = useMemo(() => {
    let start: { x: number; y: number } | undefined;
    const reset = () => {
      start = undefined;
    };
    return PanResponder.create({
      onStartShouldSetPanResponderCapture: ({ nativeEvent }) => {
        start =
          latest.current.enabled &&
          nativeEvent.touches.length === 1 &&
          nativeEvent.pageX <= 24
            ? { x: nativeEvent.pageX, y: nativeEvent.pageY }
            : undefined;
        return false;
      },
      onMoveShouldSetPanResponderCapture: ({ nativeEvent }) => {
        if (
          !start ||
          !latest.current.enabled ||
          nativeEvent.touches.length !== 1
        )
          return false;
        const dx = nativeEvent.pageX - start.x;
        const dy = Math.abs(nativeEvent.pageY - start.y);
        if (dy > 12 && dy >= dx) reset();
        return !!start && dx > 12 && dx > dy * 1.5;
      },
      onPanResponderRelease: ({ nativeEvent }) => {
        const dx = start ? nativeEvent.pageX - start.x : 0;
        const dy = start ? Math.abs(nativeEvent.pageY - start.y) : 0;
        reset();
        if (latest.current.enabled && dx >= 72 && dx > dy * 1.5) {
          latest.current.goBack();
        }
      },
      onPanResponderStart: (_, gesture) => {
        if (gesture.numberActiveTouches > 1) reset();
      },
      onPanResponderTerminate: reset,
    });
  }, []);

  return Platform.OS === "ios" && enabled ? responder.panHandlers : undefined;
}
