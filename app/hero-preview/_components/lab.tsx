"use client";

import { useEffect, useRef, useState } from "react";
import { devices, variants } from "./variants";

export function Lab({ initialVariant, initialDevice }: { initialVariant: string; initialDevice: string }) {
  const [variantId, setVariant] = useState(initialVariant);
  const [deviceId, setDevice] = useState(initialDevice);
  const [reload, setReload] = useState(0);
  const [box, setBox] = useState<{ width: number; height: number } | null>(null);
  const stage = useRef<HTMLDivElement>(null);

  const variant = variants.find((v) => v.id === variantId) ?? variants[0];
  const device = devices.find((d) => d.id === deviceId) ?? devices[0];
  const src = "/hero-preview/vista/" + variant.id;

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setBox({ width: entry.contentRect.width, height: entry.contentRect.height }));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    window.history.replaceState(null, "", "?v=" + variant.id + "&vista=" + device.id);
  }, [variant.id, device.id]);

  // El iframe mide lo mismo que el dispositivo (así valen sus media queries) y se achica para entrar.
  // En escritorio, si sobra ancho, lo ocupa entero.
  const width = box && device.id === "desktop" ? Math.max(device.width, Math.floor(box.width)) : device.width;
  const scale = box ? Math.min(1, box.width / width) : 1;
  const framed = device.id === "tablet" || device.id === "mobile";

  return (
    <div className="lab">
      <header className="lab-bar">
        <div className="lab-row">
          <div className="lab-group" role="group" aria-label="Variante">
            {variants.map((v) => (
              <button key={v.id} type="button" aria-pressed={v.id === variant.id}
                onClick={() => { setVariant(v.id); setReload((n) => n + 1); }}>
                <span className="lab-number">0{v.id}</span> <span className="lab-name">{v.name}</span>
              </button>
            ))}
          </div>
          <div className="lab-group lab-devices" role="group" aria-label="Tamaño de pantalla">
            {devices.map((d) => (
              <button key={d.id} type="button" aria-pressed={d.id === device.id} onClick={() => setDevice(d.id)}>{d.name}</button>
            ))}
          </div>
        </div>
        <div className="lab-row lab-info">
          <p aria-live="polite"><strong>0{variant.id} {variant.name}.</strong> {variant.note}</p>
          <p className="lab-size">{width} × {device.height}{scale < 1 && " al " + Math.round(scale * 100) + " %"}</p>
          <a href={src} target="_blank" rel="noopener">Abrir sin la barra</a>
        </div>
      </header>
      <div ref={stage} className="lab-stage">
        {box && (
          <div className={"lab-device" + (framed ? " is-framed" : "")} style={{ width: width * scale, height: device.height * scale }}>
            <iframe key={variant.id + "-" + reload} src={src} title={"Vista previa: " + variant.name}
              style={{ width, height: device.height, transform: "scale(" + scale + ")" }} />
          </div>
        )}
      </div>
    </div>
  );
}
