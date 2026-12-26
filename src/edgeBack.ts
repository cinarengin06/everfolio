import { useLayoutEffect, useState } from "react";
import { PanResponder, Platform } from "react-native";

function createResponder() {
  let enabled = false;
  let goBack = () => {};
  let start: { x: number; y: number } | undefined;
  const reset = () => {
    start = undefined;
  };
  const responder = PanResponder.create({
    onStartShouldSetPanResponderCapture: ({ nativeEvent }) => {
      start =
        enabled && nativeEvent.touches.length === 1 && nativeEvent.pageX <= 24
          ? { x: nativeEvent.pageX, y: nativeEvent.pageY }
          : undefined;
      return false;
    },
    onMoveShouldSetPanResponderCapture: ({ nativeEvent }) => {
      if (!start || !enabled || nativeEvent.touches.length !== 1) return false;
      const dx = nativeEvent.pageX - start.x;
      const dy = Math.abs(nativeEvent.pageY - start.y);
      if (dy > 12 && dy >= dx) reset();
      return !!start && dx > 12 && dx > dy * 1.5;
    },
    onPanResponderRelease: ({ nativeEvent }) => {
      const dx = start ? nativeEvent.pageX - start.x : 0;
      const dy = start ? Math.abs(nativeEvent.pageY - start.y) : 0;
      reset();
      if (enabled && dx >= 72 && dx > dy * 1.5) {
        goBack();
      }
    },
    onPanResponderStart: (_, gesture) => {
      if (gesture.numberActiveTouches > 1) reset();
    },
    onPanResponderTerminate: reset,
  });
  return {
    responder,
    update(nextEnabled: boolean, nextGoBack: () => void) {
      enabled = nextEnabled;
      goBack = nextGoBack;
    },
  };
}

export function useEdgeBack(enabled: boolean, goBack: () => void) {
  const [controller] = useState(createResponder);
  useLayoutEffect(() => {
    controller.update(enabled, goBack);
  }, [controller, enabled, goBack]);
  return Platform.OS === "ios" && enabled
    ? controller.responder.panHandlers
    : undefined;
}
