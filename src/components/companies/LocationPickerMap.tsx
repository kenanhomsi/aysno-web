"use client";

import { useEffect, useRef, useCallback } from "react";
import "leaflet/dist/leaflet.css";

interface LocationPickerMapProps {
  height?: number;
  latitude: number | null;
  longitude: number | null;
  onLocationSelect: (lat: number, lng: number) => void;
  className?: string;
}

const DEFAULT_CENTER: [number, number] = [33.5138, 36.2765];
const DEFAULT_ZOOM = 6;

export function LocationPickerMap({
  height = 250,
  latitude,
  longitude,
  onLocationSelect,
  className,
}: LocationPickerMapProps) {
  const mapRef = useRef<L.Map | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onLocationSelectRef = useRef(onLocationSelect);

  onLocationSelectRef.current = onLocationSelect;

  const placeMarker = useCallback(
    async (lat: number, lng: number) => {
      const L = await import("leaflet");

      if (!mapRef.current) return;

      if (markerRef.current) {
        markerRef.current.setLatLng([lat, lng]);
      } else {
        const greenIcon = L.divIcon({
          className: "custom-marker",
          html: `<div style="
            width: 32px; height: 32px;
            background: #10b981;
            border: 3px solid #fff;
            border-radius: 50%;
            box-shadow: 0 2px 8px rgba(0,0,0,0.3);
            display: flex; align-items: center; justify-content: center;
          ">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="white">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/>
              <circle cx="12" cy="10" r="3"/>
            </svg>
          </div>`,
          iconSize: [32, 32],
          iconAnchor: [16, 16],
        });

        markerRef.current = L.marker([lat, lng], { icon: greenIcon }).addTo(
          mapRef.current
        );
      }

      mapRef.current.setView([lat, lng], Math.max(mapRef.current.getZoom(), 10));
    },
    []
  );

  useEffect(() => {
    if (!containerRef.current) return;

    const initMap = async () => {
      const L = await import("leaflet");

      delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl:
          "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        iconUrl:
          "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        shadowUrl:
          "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
      });

      if (mapRef.current) return;

      const center: [number, number] =
        latitude !== null && longitude !== null
          ? [latitude, longitude]
          : DEFAULT_CENTER;
      const zoom =
        latitude !== null && longitude !== null ? 12 : DEFAULT_ZOOM;

      const map = L.map(containerRef.current!, {
        center,
        zoom,
        zoomControl: true,
        scrollWheelZoom: true,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
      }).addTo(map);

      mapRef.current = map;

      if (latitude !== null && longitude !== null) {
        placeMarker(latitude, longitude);
      }

      map.on("click", (e: L.LeafletMouseEvent) => {
        const { lat, lng } = e.latlng;
        placeMarker(lat, lng);
        onLocationSelectRef.current(lat, lng);
      });
    };

    initMap();

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (latitude !== null && longitude !== null && mapRef.current) {
      placeMarker(latitude, longitude);
    }
  }, [latitude, longitude, placeMarker]);

  return (
    <div
      ref={containerRef}
      className={className}
      style={{
        height,
        width: "100%",
        borderRadius: "0.5rem",
        overflow: "hidden",
        border: "1px solid hsl(var(--border))",
        zIndex: 0,
      }}
    />
  );
}
