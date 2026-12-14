import { useEffect, useState } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';

export default function HeatmapLayer({ points = [] }) {
  const map = useMap();
  const [heatReady, setHeatReady] = useState(
    () => typeof L.heatLayer === 'function'
  );

  useEffect(() => {
    if (heatReady) return;
    window.L = L;
    import('leaflet.heat').then(() => {
      setHeatReady(true);
    });
  }, [heatReady]);

  useEffect(() => {
    if (!map || !heatReady || !points.length || typeof L.heatLayer !== 'function') {
      return;
    }

    const heatData = points.map((p) => [p.lat, p.lng, p.intensity || 0.7]);
    const heatLayer = L.heatLayer(heatData, {
      radius: 28,
      blur: 20,
      maxZoom: 15,
      gradient: {
        0.2: '#38bdf8',
        0.5: '#facc15',
        0.8: '#f97316',
        1.0: '#dc2626',
      },
    }).addTo(map);

    return () => {
      map.removeLayer(heatLayer);
    };
  }, [map, heatReady, points]);

  return null;
}
