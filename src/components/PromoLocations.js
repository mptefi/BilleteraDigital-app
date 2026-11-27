import React, { useEffect, useState } from "react";
import { Linking, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Location from "expo-location";
import FeaturePermission from "./FeaturePermission";
import { FeatureButton, FeatureStatus } from "./FeatureScreen";
import PromoMap from "./PromoMap";
import useFeaturePermission from "../hooks/useFeaturePermission";
import { distanceInKm } from "../data/foodPromos";
import { COLORS } from "../theme/colors";

async function locate() {
  if (!await Location.hasServicesEnabledAsync()) {
    return { error: "Activa la ubicación del dispositivo y vuelve a intentar." };
  }
  const cached = await Location.getLastKnownPositionAsync({ maxAge: 60_000, requiredAccuracy: 1000 }).catch(() => null);
  const result = cached || await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.High,
    mayShowUserSettingsDialog: false,
  });
  const { latitude, longitude } = result.coords;
  return { position: { latitude, longitude } };
}

function formatDistance(distance) {
  return distance < 1 ? `${Math.round(distance * 1000)} m` : `${distance.toFixed(1)} km`;
}

export default function PromoLocations({ locations }) {
  const access = useFeaturePermission(Location.getForegroundPermissionsAsync, Location.requestForegroundPermissionsAsync);
  const granted = access.permission?.granted === true;
  const blocked = access.permission?.canAskAgain === false;
  const [attempt, setAttempt] = useState(0);
  const [fix, setFix] = useState(null);
  const [expanded, setExpanded] = useState(false);
  const [linkError, setLinkError] = useState(false);

  useEffect(() => {
    if (!granted) {
      setFix(null);
      return;
    }
    let active = true;
    setFix(null);
    const finish = (result) => {
      if (!active) return;
      active = false;
      clearTimeout(timeout);
      setFix(result);
    };
    const timeout = setTimeout(() => finish({ error: "La ubicación está tardando. Vuelve a intentar." }), 15_000);
    locate().then(finish, () => finish({ error: "No pudimos obtener tu ubicación. Vuelve a intentar." }));
    return () => {
      active = false;
      clearTimeout(timeout);
    };
  }, [granted, attempt]);

  const position = granted ? fix?.position : null;
  const nearby = locations
    .map((location) => ({ ...location, distance: position ? distanceInKm(position, location) : null }))
    .sort((a, b) => a.distance - b.distance);
  const closeMap = () => setExpanded(false);

  const openDirections = (location) => {
    setLinkError(false);
    const destination = encodeURIComponent(`${location.latitude},${location.longitude}`);
    Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${destination}`).catch(() => setLinkError(true));
  };

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text accessibilityRole="header" style={styles.title}>Locales disponibles</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Ampliar mapa" onPress={() => setExpanded(true)} style={styles.expand}>
          <Feather name="maximize-2" size={18} color={COLORS.textPrimary} />
          <Text style={styles.expandText}>Ampliar</Text>
        </Pressable>
      </View>
      <Text style={styles.caption}>Puntos de referencia de la demo · Lima</Text>
      <View style={styles.map}>
        {!expanded && <PromoMap locations={locations} position={position} />}
      </View>
      {!granted && (
        <FeaturePermission
          value={access}
          icon="map-pin"
          title="Ubicación"
          reason="Usa tu ubicación para ver qué locales quedan más cerca."
          buttonLabel="Permitir ubicación"
          dialogTitle="Permite el acceso a tu ubicación"
          deniedMessage="Puedes seguir usando el mapa y consultar la lista de locales."
          blockedMessage="Activa el permiso de ubicación en Ajustes para ver las distancias."
          onOpenSettings={blocked ? () => Linking.openSettings().catch(() => setLinkError(true)) : undefined}
        />
      )}
      {granted && !fix && <FeatureStatus loadingLabel="Buscando ubicación" message="Buscando tu ubicación…" />}
      {granted && fix?.error && (
        <>
          <FeatureStatus icon="map-pin" message={fix.error} />
          <FeatureButton secondary label="Reintentar ubicación" onPress={() => setAttempt((current) => current + 1)} />
        </>
      )}
      {linkError && <FeatureStatus icon="alert-circle" tone="error" message="No pudimos abrir el enlace en este dispositivo." />}
      <View style={styles.locations}>
        {nearby.map((location) => (
          <Pressable
            key={location.name} accessibilityRole="button" accessibilityHint="Abre las indicaciones en Maps"
            onPress={() => openDirections(location)} style={styles.location}
          >
            <View style={styles.pin}><Feather name="map-pin" size={17} color="#924600" /></View>
            <View style={styles.locationCopy}>
              <Text style={styles.locationName}>{location.name}</Text>
              <Text style={styles.caption}>
                {location.district}{location.distance !== null && ` · ${formatDistance(location.distance)}`}
              </Text>
            </View>
            <Feather name="navigation" size={18} color="#924600" />
          </Pressable>
        ))}
      </View>
      {expanded && (
        <Modal animationType="slide" onRequestClose={closeMap}>
          <SafeAreaView style={styles.fullScreen}>
            <View style={styles.fullHeader}>
              <Text accessibilityRole="header" style={styles.title}>Mapa de locales</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Cerrar mapa" onPress={closeMap} style={styles.expand}>
                <Feather name="x" size={23} color={COLORS.textPrimary} />
              </Pressable>
            </View>
            <View style={styles.fullMap}><PromoMap locations={locations} position={position} expanded /></View>
          </SafeAreaView>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 12 },
  sectionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  title: { flexShrink: 1, color: COLORS.textPrimary, fontSize: 22, fontWeight: "800" },
  caption: { color: COLORS.textSecondary, fontSize: 14, lineHeight: 20 },
  expand: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, minHeight: 44, minWidth: 44, paddingHorizontal: 10, borderRadius: 14, backgroundColor: COLORS.primaryLight },
  expandText: { color: COLORS.textPrimary, fontSize: 13, fontWeight: "700" },
  map: { height: 220, borderRadius: 18, overflow: "hidden", borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.primaryLight },
  locations: { backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border, borderRadius: 18, paddingHorizontal: 13 },
  location: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 65, paddingVertical: 9 },
  pin: { width: 38, height: 38, borderRadius: 13, backgroundColor: COLORS.primaryLight, alignItems: "center", justifyContent: "center" },
  locationCopy: { flex: 1, gap: 2 },
  locationName: { color: COLORS.textPrimary, fontSize: 15, fontWeight: "700" },
  fullScreen: { flex: 1, backgroundColor: COLORS.white },
  fullHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 16, gap: 10 },
  fullMap: { flex: 1 },
});
