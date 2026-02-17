"use client";

import { useEffect, useMemo, useRef } from "react";
import type { Company } from "@/types/database";
import "leaflet/dist/leaflet.css";

type MapCompany = Pick<
  Company,
  "id" | "name" | "latitude" | "longitude" | "address" | "city" | "country"
>;

interface LeafletMapProps {
  companies: MapCompany[];
  height?: number;
  className?: string;
}

const DEFAULT_CENTER: [number, number] = [33.5138, 36.2765];
const DEFAULT_ZOOM = 5;

export function LeafletMap({
  companies,
  height = 400,
  className,
}: LeafletMapProps) {
  const mapRef = useRef<L.Map | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const markersRef = useRef<L.LayerGroup | null>(null);

  const companiesWithLocation = useMemo(
    () =>
      companies.filter(
        (c) =>
          typeof c.latitude === "number" &&
          typeof c.longitude === "number" &&
          c.latitude !== null &&
          c.longitude !== null
      ),
    [companies]
  );

  useEffect(() => {
    if (!containerRef.current) return;

    let L: typeof import("leaflet");

    const initMap = async () => {
      L = await import("leaflet");

      // Fix default marker icon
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

      const map = L.map(containerRef.current!, {
        center: DEFAULT_CENTER,
        zoom: DEFAULT_ZOOM,
        zoomControl: true,
        scrollWheelZoom: true,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
      }).addTo(map);

      markersRef.current = L.layerGroup().addTo(map);
      mapRef.current = map;

      updateMarkers(L);
    };

    const updateMarkers = (leaflet: typeof import("leaflet")) => {
      if (!markersRef.current || !mapRef.current) return;

      markersRef.current.clearLayers();

      const redIcon = leaflet.divIcon({
        className: "custom-marker",
        html: `<div style="
          width: 28px; height: 28px;
          background: #ef4444;
          border: 3px solid #fff;
          border-radius: 50%;
          box-shadow: 0 2px 8px rgba(0,0,0,0.3);
          display: flex; align-items: center; justify-content: center;
        ">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="white">
            <path d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/>
          </svg>
        </div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
        popupAnchor: [0, -14],
      });

      const bounds: [number, number][] = [];

      companiesWithLocation.forEach((company) => {
        const lat = company.latitude!;
        const lng = company.longitude!;
        bounds.push([lat, lng]);

        const locationParts = [company.address, company.city, company.country]
          .filter(Boolean)
          .join(", ");

        const popup = `
          <div style="min-width: 160px; font-family: system-ui, sans-serif;">
            <p style="font-weight: 600; font-size: 14px; margin: 0 0 4px 0;">${company.name}</p>
            ${locationParts ? `<p style="font-size: 12px; color: #6b7280; margin: 0;">${locationParts}</p>` : ""}
          </div>
        `;

        leaflet
          .marker([lat, lng], { icon: redIcon })
          .bindPopup(popup)
          .addTo(markersRef.current!);
      });

      if (bounds.length > 0) {
        mapRef.current!.fitBounds(bounds, {
          padding: [40, 40],
          maxZoom: 12,
        });
      }
    };

    initMap();

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markersRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!mapRef.current || !markersRef.current) return;

    const updateAsync = async () => {
      const L = await import("leaflet");

      markersRef.current!.clearLayers();

      const redIcon = L.divIcon({
        className: "custom-marker",
        html: `<div style="
          width: 28px; height: 28px;
          background: #ef4444;
          border: 3px solid #fff;
          border-radius: 50%;
          box-shadow: 0 2px 8px rgba(0,0,0,0.3);
          display: flex; align-items: center; justify-content: center;
        ">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="white">
            <path d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/>
          </svg>
        </div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
        popupAnchor: [0, -14],
      });

      const bounds: [number, number][] = [];

      companiesWithLocation.forEach((company) => {
        const lat = company.latitude!;
        const lng = company.longitude!;
        bounds.push([lat, lng]);

        const locationParts = [company.address, company.city, company.country]
          .filter(Boolean)
          .join(", ");

        const popup = `
          <div style="min-width: 160px; font-family: system-ui, sans-serif;">
            <p style="font-weight: 600; font-size: 14px; margin: 0 0 4px 0;">${company.name}</p>
            ${locationParts ? `<p style="font-size: 12px; color: #6b7280; margin: 0;">${locationParts}</p>` : ""}
          </div>
        `;

        L.marker([lat, lng], { icon: redIcon })
          .bindPopup(popup)
          .addTo(markersRef.current!);
      });

      if (bounds.length > 0) {
        mapRef.current!.fitBounds(bounds, {
          padding: [40, 40],
          maxZoom: 12,
        });
      }
    };

    updateAsync();
  }, [companiesWithLocation]);

  return (
    <div
      ref={containerRef}
      className={className}
      style={{
        height,
        width: "100%",
        borderRadius: "0.75rem",
        overflow: "hidden",
        zIndex: 0,
      }}
    />
  );
}
