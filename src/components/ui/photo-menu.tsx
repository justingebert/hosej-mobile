import * as ImagePicker from "expo-image-picker";
import { Alert, Linking, type ViewProps } from "react-native";
import type { PickedImage } from "@/lib/api/upload";
import { Menu, type MenuItem } from "./menu";

/**
 * Take / choose / remove a photo, as the system's menu on whatever it wraps.
 * It owns the OS pickers and the camera permission (asked on tap, never at
 * launch); the parent decides what to do with the photo.
 */
export function PhotoMenu({
  options,
  onPick,
  onRemove,
  ...props
}: ViewProps & {
  label: string;
  options: ImagePicker.ImagePickerOptions;
  onPick: (image: PickedImage) => void;
  /** Leave out when there is nothing to remove. */
  onRemove?: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  const handleResult = (result: ImagePicker.ImagePickerResult) => {
    if (result.canceled) return;
    const asset = result.assets[0];
    onPick({ uri: asset.uri, mimeType: asset.mimeType, fileName: asset.fileName });
  };

  const takePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      // The system only asks once, so say why nothing happens.
      if (!permission.canAskAgain) {
        Alert.alert("HoseJ can’t use the camera", "You can turn it on in your phone’s settings.", [
          { text: "Not now", style: "cancel" },
          { text: "Open settings", onPress: () => void Linking.openSettings() },
        ]);
      }
      return;
    }
    handleResult(await ImagePicker.launchCameraAsync(options));
  };

  const choosePhoto = async () => {
    handleResult(await ImagePicker.launchImageLibraryAsync(options));
  };

  const items: MenuItem[] = [
    { label: "Take Photo", icon: "camera", onPress: () => void takePhoto() },
    { label: "Choose Photo", icon: "photo", onPress: () => void choosePhoto() },
  ];
  if (onRemove) {
    items.push({ label: "Remove Photo", icon: "trash", destructive: true, onPress: onRemove });
  }

  return <Menu items={items} {...props} />;
}
