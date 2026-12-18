"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { LatLng, Map as LeafletMap } from "leaflet";
import { LuLocateFixed, LuMapPin } from "react-icons/lu";
import { badgeLabels, statuses } from "./labels";
import type { MapListing } from "./map-data";
import { propertyLink } from "./property-link";

const sharedPointZoom = 15;

function popupFor(listing: MapListing, returnUrl: string) {
  const popup = document.createElement("div");
  popup.className = "map-popup";
  const link = document.createElement("a");
  const badge = document.createElement("span");
  const detail = document.createElement("p");
  link.href = propertyLink(listing.slug, returnUrl);
  link.textContent = listing.title;
  badge.className = "map-operation";
  badge.dataset.operation = listing.operation;
  badge.textContent = badgeLabels[listing.operation];
  detail.textContent = [listing.reserved && statuses.reservada, listing.price, listing.location, listing.approximate && "Por localidad"].filter(Boolean).join(" · ");
  popup.append(link, badge, detail);
  return popup;
}

export function CatalogMap({ listings, returnUrl }: { listings: MapListing[]; returnUrl: string }) {
  const container = useRef<HTMLDivElement>(null);
  const locate = useRef<((listing: MapListing) => void) | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const located = listings.filter((listing) => listing.point);
  const hasLocations = located.length > 0;

  useEffect(() => {
    if (!hasLocations || !container.current) return;
    const element = container.current;
    let cancelled = false;
    let map: LeafletMap | undefined;
    let resize: ResizeObserver | undefined;
    let tileTimeout: number | undefined;

    void import("leaflet").then((L) => {
      if (cancelled) return;
      // Los pasos intermedios permiten encuadrar el grupo completo en mapas angostos.
      const zoomStep = () => element.clientWidth < 400 ? 0.25 : 1;
      const leaflet = L.map(element, { scrollWheelZoom: false, maxZoom: 19, zoomSnap: zoomStep() });
      map = leaflet;
      leaflet.attributionControl.setPrefix(false);
      let hasTiles = false;
      tileTimeout = window.setTimeout(() => setStatus("error"), 10000);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · <a href="https://www.argentina.gob.ar/georef">Servicio Georef</a>',
      }).on("tileload", () => {
        hasTiles = true;
        window.clearTimeout(tileTimeout);
        if (!cancelled) setStatus("ready");
      }).on("load", () => {
        if (!hasTiles && !cancelled) setStatus("error");
      })
        .addTo(leaflet);

      const points = listings.flatMap((listing) => listing.point
        ? [{ listing, latLng: L.latLng(listing.point.lat, listing.point.lon) }]
        : []);
      const bounds = L.latLngBounds(points.map(({ latLng }) => latLng));
      leaflet.fitBounds(bounds, { paddingTopLeft: [78, 60], paddingBottomRight: [70, 44], maxZoom: 14, animate: false });
      const pins = L.layerGroup().addTo(leaflet);
      const popupOptions = () => ({ maxWidth: Math.min(290, element.clientWidth - 64), offset: L.point(0, -12) });

      locate.current = (listing) => {
        if (!listing.point) return;
        const center = L.latLng(listing.point.lat, listing.point.lon);
        leaflet.setView(center, Math.max(leaflet.getZoom(), sharedPointZoom), { animate: false });
        L.popup(popupOptions()).setLatLng(center).setContent(popupFor(listing, returnUrl)).openOn(leaflet);
      };

      function pin(at: LatLng, text: string, title: string, operation?: MapListing["operation"], reserved = false) {
        const label = document.createElement("span");
        if (operation) label.dataset.operation = operation;
        if (reserved) label.dataset.reserved = "true";
        label.textContent = text;
        const marker = L.marker(at, {
          icon: L.divIcon({ className: "catalog-map-pin", html: label, iconSize: undefined, iconAnchor: [0, 0] }),
          title,
        }).addTo(pins);
        marker.getElement()?.setAttribute("aria-label", title);
        return marker;
      }

      function pricePin(listing: MapListing, at: LatLng) {
        const title = [badgeLabels[listing.operation], listing.reserved && statuses.reservada, listing.title].filter(Boolean).join(" · ");
        pin(at, listing.price, title, listing.operation, listing.reserved)
          .bindPopup(popupFor(listing, returnUrl), popupOptions());
      }

      function drawGroup(items: typeof points) {
        const { listing } = items[0];
        const area = L.latLngBounds(items.map((item) => item.latLng));
        const sharedPoint = area.getSouthWest().equals(area.getNorthEast());
        const zoom = leaflet.getZoom();

        // Si el zoom ya no puede separarlas, conectar cada precio a su ubicación real.
        if ((sharedPoint && zoom >= sharedPointZoom) || zoom >= leaflet.getMaxZoom()) {
          const center = leaflet.latLngToLayerPoint(area.getCenter());
          const distance = Math.min(76, leaflet.getSize().x / 4);
          items.forEach((item, index) => {
            const right = index % 2;
            const rows = Math.ceil((items.length - right) / 2);
            const x = right ? distance : -distance;
            const y = (Math.floor(index / 2) - (rows - 1) / 2) * 40;
            const position = leaflet.layerPointToLatLng(center.add([x, y]));
            L.polyline([item.latLng, position], { color: "#392e34", weight: 1.5, interactive: false }).addTo(pins);
            pricePin(item.listing, position);
          });
          L.circleMarker(area.getCenter(), { radius: 4, weight: 2, color: "#fff", fillColor: "#392e34", fillOpacity: 1, interactive: false }).addTo(pins);
          return;
        }

        const count = items.length + " propiedades";
        const sameOperation = items.every((item) => item.listing.operation === listing.operation);
        const marker = pin(area.getCenter(), count, "Acercar a " + count, sameOperation ? listing.operation : undefined);
        const zoomIn = () => {
          const fit = sharedPoint ? sharedPointZoom : leaflet.getBoundsZoom(area, false, L.point(112, 80));
          leaflet.closePopup();
          leaflet.flyTo(area.getCenter(), Math.min(leaflet.getMaxZoom(), Math.max(zoom + zoomStep(), fit)), {
            animate: !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
            duration: 0.45,
          });
        };
        marker.on("click", zoomIn);
        marker.on("keydown", ({ originalEvent }) => {
          if (originalEvent.key === "Enter" || originalEvent.key === " ") {
            L.DomEvent.stop(originalEvent);
            zoomIn();
          }
        });
      }

      function drawMarkers() {
        pins.clearLayers();
        const width = leaflet.getSize().x;
        const projected = points.map((item) => ({ ...item, pixel: leaflet.latLngToLayerPoint(item.latLng) }));
        const groups: (typeof projected)[] = [];
        for (const item of projected) {
          const { x, y } = item.pixel;
          // En pantallas angostas, un grupo no debe abarcar más de la mitad del mapa.
          const group = groups.find((g) => Math.abs(g[0].pixel.x - x) < 144 && Math.abs(g[0].pixel.y - y) < 38
            && g.every(({ pixel }) => Math.abs(pixel.x - x) < width / 2));
          if (group) group.push(item);
          else groups.push([item]);
        }
        for (const items of groups) {
          if (items.length === 1) pricePin(items[0].listing, items[0].latLng);
          else drawGroup(items);
        }
      }
      drawMarkers();
      leaflet.on("zoomend", drawMarkers);
      leaflet.on("resize", () => {
        leaflet.options.zoomSnap = zoomStep();
        drawMarkers();
      });
      resize = new ResizeObserver(() => leaflet.invalidateSize({ pan: false }));
      resize.observe(element);
    }).catch(() => { if (!cancelled) setStatus("error"); });

    return () => {
      cancelled = true;
      window.clearTimeout(tileTimeout);
      resize?.disconnect();
      map?.remove();
      locate.current = null;
    };
  }, [hasLocations, listings, returnUrl]);

  return (
    <div className="catalog-map-view">
      <div className="catalog-map-frame">
        {hasLocations ? (
          <>
            <div className="catalog-map" ref={container} role="region" aria-label="Mapa interactivo de propiedades" />
            {status !== "ready" && <p className="map-status" role="status">
              {status === "loading" ? "Cargando mapa…" : "El mapa base no está disponible en este momento."}
            </p>}
          </>
        ) : <p className="catalog-map-empty"><LuMapPin size={24} aria-hidden="true" /> No encontramos ubicaciones para estas propiedades.</p>}
      </div>
      <div className="catalog-map-results">
        {located.some((listing) => listing.approximate) && <p className="muted">Las ubicaciones por localidad son aproximadas.</p>}
        <ul aria-label="Propiedades de esta página" className="catalog-map-list" role="list">
          {listings.map((listing) => (
            <li key={listing.id}>
              <Link href={propertyLink(listing.slug, returnUrl)} className="map-list-link">
                {listing.thumbnail && <span className="map-list-photo"><Image src={listing.thumbnail} alt="" fill sizes="64px" /></span>}
                <span className="map-list-copy">
                  <strong>{listing.title}</strong>
                  <span className="map-list-location">{listing.location}</span>
                  <span className="map-list-price">
                    {listing.price}
                    <span className="map-operation" data-operation={listing.operation}>{badgeLabels[listing.operation]}</span>
                    {listing.reserved && <span className="badge-status reservada">{statuses.reservada}</span>}
                  </span>
                  {(!listing.point || listing.approximate) && <small>{listing.point ? "Por localidad" : "Sin ubicación en el mapa"}</small>}
                </span>
              </Link>
              {listing.point && <button type="button" className="map-locate" disabled={status === "loading"}
                aria-label={"Ubicar en el mapa: " + listing.title}
                onClick={() => {
                  container.current?.scrollIntoView({ block: "nearest" });
                  locate.current?.(listing);
                }}>
                <LuLocateFixed size={20} aria-hidden="true" />
              </button>}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
