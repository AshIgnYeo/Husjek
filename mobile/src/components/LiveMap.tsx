import { useEffect, useMemo, useRef } from "react";
import { StyleSheet, View } from "react-native";
import { WebView } from "react-native-webview";
import { colors } from "../theme";

interface Props {
  pickupLat: number;
  pickupLng: number;
  driverLat: number | null;
  driverLng: number | null;
}

// OpenStreetMap blocks tile requests that look like an embedded browser with
// no referrer, so the map identifies itself as the Husjek app instead.
const USER_AGENT = "Husjek/1.0 (Android app)";

function buildHtml(pickupLat: number, pickupLng: number) {
  return `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=" crossorigin="">
<style>
  html, body, #map { margin: 0; height: 100%; background: ${colors.card}; }
  .leaflet-control-attribution { font-size: 9px; background: rgba(26,26,46,0.7) !important; color: #9ca3af; }
  .leaflet-control-attribution a { color: #9ca3af; }
</style>
</head>
<body>
<div id="map"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" integrity="sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=" crossorigin=""></script>
<script>
  var pickup = [${pickupLat}, ${pickupLng}];
  var map = L.map('map', { zoomControl: false }).setView(pickup, 14);
  map.attributionControl.setPrefix(false);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap'
  }).addTo(map);

  function emojiIcon(emoji, anchorY) {
    return L.divIcon({
      html: '<div style="font-size:28px;text-align:center;line-height:1">' + emoji + '</div>',
      iconSize: [32, 32],
      iconAnchor: [16, anchorY],
      className: ''
    });
  }

  L.marker(pickup, { icon: emojiIcon('📍', 32) })
    .addTo(map)
    .bindTooltip('Pickup', { permanent: true, direction: 'top', offset: [0, -30] });

  var driver = null;
  window.updateDriver = function (lat, lng) {
    if (!driver) {
      driver = L.marker([lat, lng], { icon: emojiIcon('🚗', 16) }).addTo(map);
    } else {
      driver.setLatLng([lat, lng]);
    }
    map.fitBounds(L.latLngBounds(pickup, [lat, lng]), { padding: [50, 50], maxZoom: 16, animate: true });
  };
</script>
</body>
</html>`;
}

export default function LiveMap({ pickupLat, pickupLng, driverLat, driverLng }: Props) {
  // The package's default type parameter collapses to never under TS 6, so pass one explicitly.
  const webRef = useRef<WebView<object>>(null);
  const loadedRef = useRef(false);
  const html = useMemo(() => buildHtml(pickupLat, pickupLng), [pickupLat, pickupLng]);

  const pushDriver = () => {
    if (!loadedRef.current || driverLat == null || driverLng == null) return;
    webRef.current?.injectJavaScript(`window.updateDriver && window.updateDriver(${driverLat}, ${driverLng}); true;`);
  };

  useEffect(pushDriver, [driverLat, driverLng]);

  return (
    <View style={styles.container}>
      <WebView<object>
        ref={webRef}
        source={{ html }}
        originWhitelist={["*"]}
        userAgent={USER_AGENT}
        scrollEnabled={false}
        style={styles.web}
        onLoadEnd={() => {
          loadedRef.current = true;
          pushDriver();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    height: 224,
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(55, 65, 81, 0.5)",
  },
  web: { backgroundColor: colors.card },
});
