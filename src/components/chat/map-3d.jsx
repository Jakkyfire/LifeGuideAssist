import { useEffect, useRef, useState } from "react";
import { Bus, Car, Building2, Mountain, Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
const STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";
/**
 * Tilted 3D vector map (MapLibre GL) with toggleable building extrusions,
 * hillshade terrain, live bus routes (Overpass) and a traffic-weight overlay.
 * MapLibre is browser-only, so this module is loaded lazily after hydration.
 */
export function Map3D({ lat, lon, zoom, label }) {
  const container = useRef(null);
  const mapRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [layers, setLayers] = useState({
    buildings: true,
    terrain: false,
    bus: false,
    traffic: false,
  });
  useEffect(() => {
    let cancelled = false;
    let map = null;
    void (async () => {
      const maplibre = await import("maplibre-gl");
      await import("maplibre-gl/dist/maplibre-gl.css");
      if (cancelled || !container.current) return;
      map = new maplibre.Map({
        container: container.current,
        style: STYLE_URL,
        center: [lon, lat],
        zoom: Math.max(zoom, 15),
        pitch: 62,
        bearing: -22,
        canvasContextAttributes: { antialias: true },
      });
      mapRef.current = map;
      map.addControl(new maplibre.NavigationControl({ visualizePitch: true }), "top-right");
      new maplibre.Marker({ color: "#22b8a6" }).setLngLat([lon, lat]).addTo(map);
      map.on("load", () => {
        if (!map) return;
        // 3D building extrusions from the vector tiles.
        map.addLayer({
          id: "rb-buildings",
          type: "fill-extrusion",
          source: "openmaptiles",
          "source-layer": "building",
          minzoom: 13,
          paint: {
            "fill-extrusion-color": [
              "interpolate",
              ["linear"],
              ["coalesce", ["get", "render_height"], 6],
              0,
              "#7c8798",
              40,
              "#9aa6b8",
              120,
              "#c9d3e0",
            ],
            "fill-extrusion-height": ["coalesce", ["get", "render_height"], 8],
            "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0],
            "fill-extrusion-opacity": 0.92,
          },
        });
        // Terrain hillshade (raster-dem) for relief, off by default.
        map.addSource("rb-dem", {
          type: "raster-dem",
          tiles: ["https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"],
          encoding: "terrarium",
          tileSize: 256,
          maxzoom: 13,
        });
        // Traffic-weight overlay: emphasises road hierarchy like a live traffic map.
        map.addLayer({
          id: "rb-traffic",
          type: "line",
          source: "openmaptiles",
          "source-layer": "transportation",
          filter: [
            "in",
            ["get", "class"],
            ["literal", ["motorway", "trunk", "primary", "secondary"]],
          ],
          layout: { "line-cap": "round", visibility: "none" },
          paint: {
            "line-color": [
              "match",
              ["get", "class"],
              "motorway",
              "#ef4444",
              "trunk",
              "#f97316",
              "primary",
              "#f59e0b",
              "#eab308",
            ],
            "line-width": ["interpolate", ["linear"], ["zoom"], 10, 1.5, 16, 7],
            "line-opacity": 0.85,
          },
        });
        // Bus routes, fetched live from Overpass around the view centre.
        map.addSource("rb-bus", {
          type: "geojson",
          data: { type: "FeatureCollection", features: [] },
        });
        map.addLayer({
          id: "rb-bus-lines",
          type: "line",
          source: "rb-bus",
          layout: { "line-cap": "round", visibility: "none" },
          paint: {
            "line-color": "#2563eb",
            "line-width": ["interpolate", ["linear"], ["zoom"], 10, 1.5, 16, 5],
            "line-opacity": 0.9,
          },
        });
        setReady(true);
      });
    })();
    return () => {
      cancelled = true;
      map?.remove();
      mapRef.current = null;
    };
  }, [lat, lon, zoom]);
  // Apply layer toggles.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    if (map.getLayer("rb-buildings")) {
      map.setLayoutProperty("rb-buildings", "visibility", layers.buildings ? "visible" : "none");
    }
    if (map.getLayer("rb-traffic")) {
      map.setLayoutProperty("rb-traffic", "visibility", layers.traffic ? "visible" : "none");
    }
    if (map.getLayer("rb-bus-lines")) {
      map.setLayoutProperty("rb-bus-lines", "visibility", layers.bus ? "visible" : "none");
    }
    map.setTerrain(layers.terrain ? { source: "rb-dem", exaggeration: 1.4 } : null);
  }, [layers, ready]);
  // Lazy-load bus route geometry the first time the layer is switched on.
  const busLoaded = useRef(false);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || !layers.bus || busLoaded.current) return;
    busLoaded.current = true;
    const query = `[out:json][timeout:25];way(around:2500,${lat},${lon})["route"="bus"];out geom;relation(around:2500,${lat},${lon})["route"="bus"];out geom;`;
    void fetch("https://overpass-api.de/api/interpreter", {
      method: "POST",
      body: query,
    })
      .then((res) => res.json())
      .then((json) => {
        const features = toLineFeatures(json);
        const source = map.getSource("rb-bus");
        source?.setData({ type: "FeatureCollection", features });
      })
      .catch(() => {
        busLoaded.current = false;
      });
  }, [layers.bus, ready, lat, lon]);
  function toggle(key) {
    setLayers((current) => ({ ...current, [key]: !current[key] }));
  }
  return (
    <div className="relative h-full w-full">
      <div ref={container} className="h-full w-full" aria-label={`3D map of ${label}`} />

      <div className="pointer-events-auto absolute left-3 top-3 flex flex-wrap gap-1.5 rounded-2xl border border-border/70 bg-background/75 p-1.5 backdrop-blur">
        <LayerButton
          active={layers.buildings}
          icon={Building2}
          label="3D"
          onClick={() => toggle("buildings")}
        />
        <LayerButton
          active={layers.terrain}
          icon={Mountain}
          label="Terrain"
          onClick={() => toggle("terrain")}
        />
        <LayerButton active={layers.bus} icon={Bus} label="Buses" onClick={() => toggle("bus")} />
        <LayerButton
          active={layers.traffic}
          icon={Car}
          label="Traffic"
          onClick={() => toggle("traffic")}
        />
      </div>

      {!ready ? (
        <div className="absolute inset-0 flex items-center justify-center gap-2 bg-background/70 text-sm text-muted-foreground">
          <Compass className="h-4 w-4 animate-spin text-tool" />
          Building the map…
        </div>
      ) : null}
    </div>
  );
}
function LayerButton({ active, icon: Icon, label, onClick }) {
  return (
    <Button
      type="button"
      size="sm"
      variant={active ? "default" : "ghost"}
      className="h-7 gap-1.5 rounded-full px-2.5 text-xs"
      onClick={onClick}
    >
      <Icon className="h-3.5 w-3.5" />
      {label}
    </Button>
  );
}
function toLineFeatures(json) {
  const features = [];
  for (const element of json.elements ?? []) {
    const geometries = element.geometry
      ? [element.geometry]
      : (element.members ?? []).map((member) => member.geometry).filter(Boolean);
    for (const geometry of geometries) {
      if (geometry.length < 2) continue;
      features.push({
        type: "Feature",
        properties: {},
        geometry: {
          type: "LineString",
          coordinates: geometry.map((point) => [point.lon, point.lat]),
        },
      });
    }
  }
  return features;
}
