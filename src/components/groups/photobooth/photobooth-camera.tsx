import { CameraView, useCameraPermissions } from "expo-camera";
import { Image } from "expo-image";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { StatusBar } from "expo-status-bar";
import { X, Zap, ZapOff } from "lucide-react-native";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AppState, Linking, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ScopedTheme } from "uniwind";
import { Button } from "@/components/ui/button";
import { HapticPressable } from "@/components/ui/haptic-pressable";
import { PageNote } from "@/components/ui/page-note";
import { RoundButton } from "@/components/ui/photo-viewer";
import { Text } from "@/components/ui/text";
import { useSendPhotobooth } from "@/lib/api/photobooths";
import { haptics } from "@/lib/haptics";
import { toastError } from "@/lib/toast";
import { Selfie } from "@/components/ui/selfie";

/** Time to look into the other camera. It also needs a moment to turn around. */
const SELFIE_AFTER_MS = 1500;

/** One tap: what is in front of you, and right after it your selfie. Then check and send. */
export function PhotoboothCamera({
  groupId,
  photoboothId,
  userId,
  onClose,
}: {
  groupId: string;
  photoboothId: string;
  userId: string;
  onClose: () => void;
}) {
  const { top, bottom } = useSafeAreaInsets();
  const [permission, askPermission, checkPermission] = useCameraPermissions();
  const send = useSendPhotobooth(groupId, photoboothId, userId);
  const [back, setBack] = useState<string | null>(null);
  const [front, setFront] = useState<string | null>(null);
  const [flash, setFlash] = useState(false);

  const canAsk = permission?.status === "undetermined";
  useEffect(() => {
    if (canAsk) void askPermission();
  }, [canAsk, askPermission]);

  // Allowed in the phone's settings just now: Android keeps the app running meanwhile.
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void checkPermission();
    });
    return () => subscription.remove();
  }, [checkPermission]);

  const checking = back !== null && front !== null;

  return (
    <ScopedTheme theme="dark">
      <StatusBar style="light" />
      <View
        className="flex-1 bg-black"
        style={{ paddingTop: top, paddingBottom: Math.max(bottom, 12) }}
      >
        <View className="h-14 flex-row items-center justify-between px-4">
          <RoundButton icon={X} label="Close" onPress={onClose} />
          <Text className="font-semibold" maxFontSizeMultiplier={1.3}>
            Photobooth
          </Text>
          {permission?.granted && !back ? (
            <RoundButton
              icon={flash ? Zap : ZapOff}
              label={flash ? "Turn off the flash" : "Turn on the flash"}
              onPress={() => setFlash(!flash)}
            />
          ) : (
            <View className="size-11" />
          )}
        </View>

        {checking ? (
          <>
            <Frame>
              <Image source={{ uri: back }} style={{ flex: 1 }} contentFit="cover" />
              <Selfie uri={front} className="left-3.5 top-3.5 w-[28%] rounded-[20px]" />
            </Frame>
            <View className="mt-auto gap-2 px-5 pt-4">
              <Button
                size="lg"
                disabled={send.isPending}
                onPress={() => send.mutate({ back, front })}
              >
                <Text>{send.isPending ? "Sending" : "Send"}</Text>
              </Button>
              <Button
                size="lg"
                variant="secondary"
                disabled={send.isPending}
                onPress={() => {
                  setBack(null);
                  setFront(null);
                }}
              >
                <Text>Take them again</Text>
              </Button>
            </View>
          </>
        ) : permission?.granted ? (
          <Shutter back={back} flash={flash} onBack={setBack} onFront={setFront} />
        ) : permission && !canAsk ? (
          <>
            <PageNote
              title="HoseJ can’t use your camera"
              line="Allow it in your phone’s settings, then come back here."
            />
            <View className="px-5">
              <Button size="lg" onPress={() => void Linking.openSettings()}>
                <Text>Open phone settings</Text>
              </Button>
            </View>
          </>
        ) : null}
      </View>
    </ScopedTheme>
  );
}

function Shutter({
  back,
  flash,
  onBack,
  onFront,
}: {
  back: string | null;
  flash: boolean;
  onBack: (uri: string) => void;
  onFront: (uri: string) => void;
}) {
  const camera = useRef<CameraView>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);

  const take = async (width: number) => {
    const photo = await camera.current!.takePictureAsync({ quality: 1 });
    return smaller(photo.uri, width);
  };

  const press = async () => {
    setBusy(true);
    haptics.selection();
    try {
      if (!back) {
        onBack(await take(1440));
        await new Promise((resolve) => setTimeout(resolve, SELFIE_AFTER_MS));
        // Closed in the meantime.
        if (!camera.current) return;
        haptics.selection();
      }
      onFront(await take(960));
    } catch {
      // The first one is kept: the next tap only takes what is missing.
      toastError("That didn’t work", "Tap the button again.");
      setBusy(false);
    }
  };

  return (
    <>
      <Frame>
        <CameraView
          ref={camera}
          style={{ flex: 1 }}
          facing={back ? "front" : "back"}
          flash={flash && !back ? "on" : "off"}
          // The selfie looks the way you saw yourself.
          mirror={!!back}
          onCameraReady={() => setReady(true)}
          onMountError={() => toastError("The camera didn’t start", "Close it and try again.")}
        />
      </Frame>
      <View className="grow items-center justify-center gap-5 pt-4">
        <Text className="text-muted-foreground" accessibilityLiveRegion="polite">
          {back ? "Now you!" : "Your selfie comes right after."}
        </Text>
        <HapticPressable
          haptic={false}
          role="button"
          accessibilityLabel="Take both photos"
          accessibilityState={{ disabled: !ready || busy }}
          disabled={!ready || busy}
          onPress={() => void press()}
          className="size-20 items-center justify-center rounded-full border-4 border-white active:opacity-70 disabled:opacity-40"
        >
          <View className="size-[62px] rounded-full bg-white" />
        </HapticPressable>
      </View>
    </>
  );
}

/** Three to four, like the camera's own photos: what you see is what you send. */
function Frame({ children }: { children: ReactNode }) {
  return (
    <View
      className="mt-1.5 aspect-[3/4] max-h-[72%] self-center overflow-hidden rounded-[32px] bg-control"
      style={{ borderCurve: "continuous", width: "97%" }}
    >
      {children}
    </View>
  );
}

/** A phone's photo has 12 megapixels. That is far more than any page here shows. */
async function smaller(uri: string, width: number): Promise<string> {
  const image = await ImageManipulator.manipulate(uri).resize({ width }).renderAsync();
  const saved = await image.saveAsync({ compress: 0.75, format: SaveFormat.JPEG });
  return saved.uri;
}
