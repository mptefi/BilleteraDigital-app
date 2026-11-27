import React, { useEffect, useState } from "react";
import { Linking, StyleSheet, Text, View } from "react-native";
import * as Location from "expo-location";
import { useCameraAccess } from "../components/CameraPanel";
import FeaturePermission from "../components/FeaturePermission";
import FeatureScreen, { FeatureButton, FeatureStatus, featureStyles } from "../components/FeatureScreen";
import useFeaturePermission from "../hooks/useFeaturePermission";
import {
  openNotificationSettings, readNotificationPreference, readReminderPermission,
  remindersSupported, requestReminderPermission, setNotificationPreference,
} from "../services/reminders";
import { COLORS } from "../theme/colors";

export default function PermissionsIntroScreen({ uid, onContinue }) {
  const camera = useCameraAccess();
  const location = useFeaturePermission(Location.getForegroundPermissionsAsync, Location.requestForegroundPermissionsAsync);

  return (
    <FeatureScreen
      title="Permisos de Al Toque"
      onBack={onContinue}
      footer={<FeatureButton label="Continuar al inicio" icon="arrow-right" onPress={onContinue} />}
    >
      <View style={styles.intro}>
        <Text accessibilityRole="header" style={styles.heading}>Activa lo que necesites</Text>
        <Text style={featureStyles.body}>Los permisos son opcionales. También puedes activarlos cuando uses cada función.</Text>
      </View>
      <PermissionCard
        access={camera}
        icon="camera"
        title="Cámara"
        reason="Escanea códigos QR y toma fotos de tus comprobantes."
        buttonLabel="Permitir cámara"
        dialogTitle="Permite el acceso a la cámara"
        deniedMessage="No se otorgó el permiso de cámara."
      />
      {remindersSupported && <NotificationPermission uid={uid} />}
      <PermissionCard
        access={location}
        icon="map-pin"
        title="Ubicación"
        reason="Encuentra los locales de comida rápida más cercanos en Promos."
        buttonLabel="Permitir ubicación"
        dialogTitle="Permite el acceso a tu ubicación"
        deniedMessage="Puedes seguir consultando el mapa y la lista de locales."
      />
    </FeatureScreen>
  );
}

function NotificationPermission({ uid }) {
  const access = useFeaturePermission(readReminderPermission, requestReminderPermission);
  const [enabled, setEnabled] = useState(null);

  useEffect(() => {
    let active = true;
    readNotificationPreference(uid).then((saved) => {
      if (active) setEnabled(saved);
    });
    return () => { active = false; };
  }, [uid]);

  const openSettings = async () => {
    await openNotificationSettings();
    if (!(await setNotificationPreference(uid, true))) throw new Error("No pudimos guardar la preferencia de avisos.");
    setEnabled(true);
  };

  return (
    <PermissionCard
      access={access}
      enabled={enabled}
      icon="bell"
      title="Notificaciones"
      reason="Recibe avisos sobre movimientos, promos y seguridad."
      openSettings={openSettings}
      settingsOnly
    />
  );
}

function PermissionCard({ access, enabled = true, openSettings = Linking.openSettings, settingsOnly, ...copy }) {
  const [settingsError, setSettingsError] = useState("");
  const { permission } = access;

  if (enabled === null || (!permission && !access.error)) {
    return <FeatureStatus title={copy.title} loadingLabel={`Consultando permiso de ${copy.title.toLowerCase()}`} />;
  }
  if (permission?.granted && enabled) {
    return <FeatureStatus icon="check-circle" tone="success" title={copy.title} message="Activado" />;
  }

  const goToSettings = async () => {
    setSettingsError("");
    try {
      await openSettings();
    } catch {
      setSettingsError("No pudimos completar el cambio desde Ajustes.");
    }
  };

  const blocked = !permission?.granted && permission?.canAskAgain === false;
  return (
    <FeaturePermission
      {...copy}
      value={{ ...access, error: access.error || settingsError }}
      blockedMessage="Activa este permiso en los Ajustes del dispositivo."
      onOpenSettings={settingsOnly || blocked ? goToSettings : undefined}
    />
  );
}

const styles = StyleSheet.create({
  intro: { gap: 8 },
  heading: { color: COLORS.textPrimary, fontSize: 27, fontWeight: "800" },
});
