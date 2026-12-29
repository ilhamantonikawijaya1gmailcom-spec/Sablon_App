// HTML peta Leaflet + OpenStreetMap untuk WebView (native) maupun iframe (web).
// 100% gratis, tanpa API key: tile dari tile.openstreetmap.org, pustaka Leaflet dari unpkg.
// Komunikasi dua arah:
// - peta -> aplikasi: window.ReactNativeWebView.postMessage (native) / window.parent.postMessage (web)
// - aplikasi -> peta: fungsi global pasangPin(lat, lng, zoom) lewat injectJavaScript / postMessage

export type LatLng = { latitude: number; longitude: number };

export function buildMapHtml(center: LatLng, pin?: LatLng | null): string {
  const centerLat = Number.isFinite(center.latitude) ? center.latitude : -6.2;
  const centerLng = Number.isFinite(center.longitude) ? center.longitude : 106.816666;
  const pinLat = pin && Number.isFinite(pin.latitude) ? pin.latitude : null;
  const pinLng = pin && Number.isFinite(pin.longitude) ? pin.longitude : null;
  const initialPin = pinLat !== null && pinLng !== null ? `pasangPin(${pinLat}, ${pinLng});` : '';

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <style>
    html, body, #map { height: 100%; margin: 0; padding: 0; }
    #map { background: #e5e7eb; }
    .leaflet-control-attribution { font-size: 10px; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script>
    var map = L.map('map', { zoomControl: false }).setView([${centerLat}, ${centerLng}], 16);
    L.control.zoom({ position: 'bottomright' }).addTo(map);

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(map);

    var marker = null;

    function kirim(p) {
      var msg = JSON.stringify(p);
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(msg);
      } else if (window.parent && window.parent !== window) {
        window.parent.postMessage(msg, '*');
      }
    }

    function pasangPin(lat, lng, zoomKe) {
      if (marker) {
        marker.setLatLng([lat, lng]);
      } else {
        marker = L.marker([lat, lng], { draggable: true }).addTo(map);
        marker.on('dragend', function () {
          var p = marker.getLatLng();
          kirim({ latitude: p.lat, longitude: p.lng });
        });
      }
      if (zoomKe) map.setView([lat, lng], zoomKe);
    }

    function hapusPin() {
      if (marker) {
        map.removeLayer(marker);
        marker = null;
      }
    }

    map.on('click', function (e) {
      pasangPin(e.latlng.lat, e.latlng.lng);
      kirim({ latitude: e.latlng.lat, longitude: e.latlng.lng });
    });

    // Dukungan web (iframe): terima perintah pindah/hapus pin dari aplikasi.
    window.addEventListener('message', function (ev) {
      try {
        var d = typeof ev.data === 'string' ? JSON.parse(ev.data) : ev.data;
        if (d && d.type === 'pin' && typeof d.latitude === 'number' && typeof d.longitude === 'number') {
          pasangPin(d.latitude, d.longitude, d.zoom || 17);
        } else if (d && d.type === 'clear') {
          hapusPin();
        }
      } catch (err) {}
    });

    ${initialPin}
  </script>
</body>
</html>`;
}
