"use client";

import Script from "next/script";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";

export const COLLECT_MAP_CENTER = { lat: -37.8136, lng: 144.9631 };

export type CollectStoreMapStore = {
  id: string;
  name: string;
  top: string;
  left: string;
};

function storeMapPosition(store: CollectStoreMapStore) {
  const left = parseFloat(store.left) / 100;
  const top = parseFloat(store.top) / 100;
  return {
    lat: COLLECT_MAP_CENTER.lat - (top - 0.5) * 0.028,
    lng: COLLECT_MAP_CENTER.lng + (left - 0.54) * 0.035,
  };
}

const EMBED_MAP_URL =
  "https://maps.google.com/maps?q=-37.8136,144.9631&hl=en&z=14&output=embed";

/** Google Maps circle — translucent coral fill + solid orange ring (see store-picker mock). */
const RADIUS_CIRCLE_STYLE = {
  fillColor: "#F8845A",
  fillOpacity: 0.14,
  strokeColor: "#F25010",
  strokeOpacity: 0.72,
  strokeWeight: 2,
} as const;

function embedRadiusCircleSizePercent(radiusKm: number) {
  return Math.min(88, 34 + radiusKm * 12);
}

function useEmbedRadiusCirclePx(
  containerRef: RefObject<HTMLDivElement | null>,
  radiusKm: number,
  enabled: boolean,
) {
  const [diameterPx, setDiameterPx] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    const el = containerRef.current;
    if (!el) return;

    const update = () => {
      const minSide = Math.min(el.clientWidth, el.clientHeight);
      const scale = embedRadiusCircleSizePercent(radiusKm) / 100;
      setDiameterPx(Math.round(minSide * scale));
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [containerRef, enabled, radiusKm]);

  return diameterPx;
}

function parcelMarkerIconDataUri(selected: boolean) {
  const fill = selected ? "#F25010" : "#0B1B32";
  const size = selected ? 30 : 24;
  const r = selected ? 11 : 9;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24"><circle cx="12" cy="12" r="${r}" fill="${fill}" stroke="#fff" stroke-width="2"/><text x="12" y="16" text-anchor="middle" fill="#fff" font-size="10" font-weight="700" font-family="system-ui,sans-serif">P</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const CENTER_PIN_ICON =
  "data:image/svg+xml," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="40" viewBox="0 0 32 40"><path fill="#EA4335" d="M16 0C7.2 0 0 7.2 0 16c0 11 16 24 16 24s16-13 16-24C32 7.2 24.8 0 16 0z"/><circle cx="16" cy="16" r="6" fill="#fff"/></svg>`,
  );

type GoogleMapsApi = {
  maps: {
    Map: new (
      element: HTMLElement,
      options: Record<string, unknown>,
    ) => {
      setZoom: (zoom: number) => void;
      getZoom: () => number;
    };
    Circle: new (options: Record<string, unknown>) => {
      setMap: (map: unknown) => void;
    };
    Marker: new (options: Record<string, unknown>) => {
      addListener: (event: string, handler: () => void) => void;
      setMap: (map: unknown) => void;
    };
    Size: new (width: number, height: number) => unknown;
    Point: new (x: number, y: number) => unknown;
    ControlPosition: {
      RIGHT_CENTER: number;
    };
  };
};

function mapZoomFromScale(scale: number) {
  return Math.round(12 + ((scale - 1) / 0.2) * 1);
}

export function CollectStoreMap({
  radiusKm,
  stores,
  selectedId,
  onSelectStore,
  zoom,
}: {
  radiusKm: number;
  stores: CollectStoreMapStore[];
  selectedId: string | null;
  onSelectStore: (id: string) => void;
  zoom: number;
}) {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim() ?? "";
  const mapDivRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<InstanceType<GoogleMapsApi["maps"]["Map"]> | null>(null);
  const markersRef = useRef<InstanceType<GoogleMapsApi["maps"]["Marker"]>[]>([]);
  const centerPinRef = useRef<InstanceType<GoogleMapsApi["maps"]["Marker"]> | null>(
    null,
  );
  const circleRef = useRef<InstanceType<GoogleMapsApi["maps"]["Circle"]> | null>(
    null,
  );
  const [mapsReady, setMapsReady] = useState(false);
  const embedViewportRef = useRef<HTMLDivElement>(null);
  const embedCirclePx = useEmbedRadiusCirclePx(
    embedViewportRef,
    radiusKm,
    !apiKey,
  );

  const syncMarkers = useCallback(
    (google: GoogleMapsApi) => {
      markersRef.current.forEach((marker) => marker.setMap(null));
      markersRef.current = [];
      stores.forEach((store) => {
        const position = storeMapPosition(store);
        const selected = selectedId === store.id;
        const marker = new google.maps.Marker({
          map: mapRef.current ?? undefined,
          position,
          title: store.name,
          zIndex: selected ? 10 : 2,
          icon: {
            url: parcelMarkerIconDataUri(selected),
            scaledSize: new google.maps.Size(selected ? 30 : 24, selected ? 30 : 24),
            anchor: new google.maps.Point(selected ? 15 : 12, selected ? 15 : 12),
          },
        });
        marker.addListener("click", () => onSelectStore(store.id));
        markersRef.current.push(marker);
      });
    },
    [onSelectStore, selectedId, stores],
  );

  const initMap = useCallback(() => {
    const google = (window as unknown as { google?: GoogleMapsApi }).google;
    if (!google?.maps || !mapDivRef.current || mapRef.current) return;

    const map = new google.maps.Map(mapDivRef.current, {
      center: COLLECT_MAP_CENTER,
      zoom: mapZoomFromScale(zoom),
      disableDefaultUI: true,
      zoomControl: true,
      zoomControlOptions: {
        position: google.maps.ControlPosition.RIGHT_CENTER,
      },
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: false,
      gestureHandling: "greedy",
      clickableIcons: false,
    });
    mapRef.current = map;
    circleRef.current = new google.maps.Circle({
      map,
      center: COLLECT_MAP_CENTER,
      radius: radiusKm * 1000,
      ...RADIUS_CIRCLE_STYLE,
    });
    centerPinRef.current = new google.maps.Marker({
      map,
      position: COLLECT_MAP_CENTER,
      zIndex: 20,
      clickable: false,
      icon: {
        url: CENTER_PIN_ICON,
        scaledSize: new google.maps.Size(32, 40),
        anchor: new google.maps.Point(16, 40),
      },
    });
    syncMarkers(google);
    setMapsReady(true);
  }, [radiusKm, syncMarkers, zoom]);

  useEffect(() => {
    if ((window as unknown as { google?: GoogleMapsApi }).google?.maps) {
      initMap();
    }
  }, [initMap]);

  useEffect(() => {
    const google = (window as unknown as { google?: GoogleMapsApi }).google;
    if (!google?.maps || !mapRef.current) return;
    mapRef.current.setZoom(mapZoomFromScale(zoom));
  }, [zoom]);

  useEffect(() => {
    const google = (window as unknown as { google?: GoogleMapsApi }).google;
    if (!google?.maps || !mapRef.current) return;
    circleRef.current?.setMap(null);
    circleRef.current = new google.maps.Circle({
      map: mapRef.current,
      center: COLLECT_MAP_CENTER,
      radius: radiusKm * 1000,
      ...RADIUS_CIRCLE_STYLE,
    });
  }, [radiusKm]);

  useEffect(() => {
    const google = (window as unknown as { google?: GoogleMapsApi }).google;
    if (!google?.maps || !mapRef.current) return;
    syncMarkers(google);
  }, [syncMarkers]);

  if (apiKey) {
    return (
      <>
        <Script
          src={`https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&v=weekly`}
          strategy="lazyOnload"
          onLoad={initMap}
        />
        <div
          ref={mapDivRef}
          className={`absolute inset-0 ${mapsReady ? "" : "bg-[#E8EDF2]"}`}
        />
      </>
    );
  }

  return (
    <div ref={embedViewportRef} className="absolute inset-0">
      <div
        className="absolute inset-0 origin-center"
        style={{ transform: `scale(${zoom})` }}
      >
      <iframe
        title="PARCELPOINT stores map"
        className="h-full w-full border-0"
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        src={EMBED_MAP_URL}
      />
      {embedCirclePx > 0 ? (
        <span
          className="pointer-events-none absolute left-1/2 top-1/2 z-[1] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#F25010]/70 bg-[#F8845A]/15"
          style={{
            width: embedCirclePx,
            height: embedCirclePx,
          }}
          aria-hidden
        />
      ) : null}
      {stores.map((store) => {
        const selected = selectedId === store.id;
        return (
          <button
            key={store.id}
            type="button"
            aria-label={store.name}
            aria-pressed={selected}
            onClick={() => onSelectStore(store.id)}
            className={`absolute z-10 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white text-[9px] font-bold text-white shadow-[0_1px_3px_rgba(0,0,0,0.35)] ${
              selected ? "h-7 w-7 bg-[#F25010]" : "h-6 w-6 bg-[#0B1B32]"
            }`}
            style={{ top: store.top, left: store.left }}
          >
            P
          </button>
        );
      })}
      <span
        className="pointer-events-none absolute left-1/2 top-1/2 z-[2] -translate-x-1/2 -translate-y-full"
        aria-hidden
      >
        <svg width="28" height="36" viewBox="0 0 32 40" className="drop-shadow">
          <path
            fill="#EA4335"
            d="M16 0C7.2 0 0 7.2 0 16c0 11 16 24 16 24s16-13 16-24C32 7.2 24.8 0 16 0z"
          />
          <circle cx="16" cy="16" r="5.5" fill="#fff" />
        </svg>
      </span>
      </div>
    </div>
  );
}