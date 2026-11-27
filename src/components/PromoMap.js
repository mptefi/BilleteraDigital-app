import React, { useMemo, useState } from "react";
import { Linking, Platform, StyleSheet, Text, View } from "react-native";
import { WebView } from "react-native-webview";
import { COLORS } from "../theme/colors";
import { distanceInKm } from "../data/foodPromos";
import { FeatureButton } from "./FeatureScreen";

const osmCopyright = "https://www.openstreetmap.org/copyright";

function mapDocument(locations, position, expanded) {
  const data = JSON.stringify({ locations, position, expanded }).replace(/</g, "\\u003c");
  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css"
    integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=" crossorigin="anonymous">
  <style>
    html, body, #map { width: 100%; height: 100%; margin: 0; background: #f1ede6; }
    body { font: 14px system-ui, sans-serif; color: #572d0b; }
    #notice { position: absolute; z-index: 500; bottom: 24px; left: 8px; right: 8px;
      padding: 8px; text-align: center; border-radius: 9px; background: #fff5eb; }
    .leaflet-control-attribution a { color: #542f16; }
  </style>
</head>
<body>
  <div id="map" aria-label="Mapa de puntos de referencia"></div>
  <div id="notice" role="status">Cargando mapa…</div>
  <script src="https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js"
    integrity="sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=" crossorigin="anonymous"></script>
  <script>
    const notice = document.getElementById("notice");
    const offline = () => { notice.textContent = "Mapa sin conexión. Consulta los puntos en la lista."; };
    if (!window.L) {
      offline();
    } else {
      const { locations, position, expanded } = ${data};
      const map = L.map("map", {
        dragging: expanded, touchZoom: expanded, doubleClickZoom: expanded,
        scrollWheelZoom: expanded, boxZoom: expanded, keyboard: expanded, zoomControl: expanded
      });
      map.attributionControl.setPrefix(false);
      const places = L.featureGroup().addTo(map);
      for (const location of locations) {
        const popup = document.createElement("span");
        popup.textContent = location.name + " · " + location.district;
        L.circleMarker([location.latitude, location.longitude], {
          radius: 9, color: "#fff", weight: 3, fillColor: "${COLORS.primary}", fillOpacity: 1
        }).bindPopup(popup).addTo(places);
      }
      if (position) {
        L.circleMarker([position.latitude, position.longitude], {
          radius: 8, color: "#fff", weight: 3, fillColor: "#245cc1", fillOpacity: 1
        }).bindPopup("Tu ubicación").addTo(places);
      }
      map.fitBounds(places.getBounds(), { padding: [32, 34], maxZoom: 15 });
      let hasTiles = false;
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="${osmCopyright}">OpenStreetMap</a>'
      }).on("tileload", () => { hasTiles = true; notice.hidden = true; })
        .on("tileerror", () => { if (!hasTiles) offline(); }).addTo(map);
    }
  </script>
</body>
</html>`;
}

export default function PromoMap({ locations, position, expanded = false }) {
  const [webError, setWebError] = useState(false);
  const source = useMemo(() => {
    const nearby = position && locations.some((location) => distanceInKm(position, location) <= 25);
    return { html: mapDocument(locations, nearby ? position : null, expanded) };
  }, [locations, position, expanded]);

  if (webError) {
    return (
      <View style={styles.error}>
        <Text style={styles.errorText}>No pudimos abrir el mapa. Consulta los puntos en la lista.</Text>
        <FeatureButton secondary label="Reintentar mapa" onPress={() => setWebError(false)} />
      </View>
    );
  }

  if (Platform.OS === "web") {
    return React.createElement("iframe", {
      title: "Mapa de locales", srcDoc: source.html, sandbox: "allow-scripts allow-popups",
      style: { width: "100%", height: "100%", border: 0 },
    });
  }

  return (
    <WebView
      style={styles.map}
      source={source}
      originWhitelist={["*"]}
      applicationNameForUserAgent="AlToque/1.0"
      scrollEnabled={false}
      onShouldStartLoadWithRequest={({ url }) => {
        if (url === "about:blank" || url.startsWith("data:text/html")) return true;
        if (url === osmCopyright) Linking.openURL(url).catch(() => {});
        return false;
      }}
      onError={() => setWebError(true)}
    />
  );
}

const styles = StyleSheet.create({
  map: { backgroundColor: COLORS.primaryLight },
  error: { flex: 1, justifyContent: "center", padding: 14, gap: 12, backgroundColor: COLORS.primaryLight },
  errorText: { color: COLORS.textPrimary, textAlign: "center", lineHeight: 20 },
});
