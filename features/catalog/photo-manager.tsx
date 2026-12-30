"use client";

import {
  DndContext, DragOverlay, KeyboardSensor, MeasuringStrategy, MouseSensor, TouchSensor, closestCenter, useSensor, useSensors,
  type DragOverEvent,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable } from "@dnd-kit/sortable";
import { useEffect, useRef, useState, type DragEvent } from "react";
import { LuImagePlus, LuRotateCw, LuStar, LuX } from "react-icons/lu";
import { preferredType, shrinkImage } from "@/lib/shrink-image";
import { createUploadUrls } from "./actions";

type Item = {
  key: string;
  status: "uploading" | "done" | "error";
  name: string;
  /** Ruta en el almacenamiento: recién existe cuando la foto terminó de subir. */
  path?: string;
  url?: string;
  file?: File;
};
type Job = { key: string; file: File; path: string; token: string };

const maxSide = 1800;
const maxPhotos = 30;
/** Cuántas fotos se procesan a la vez: más satura la memoria de un celular con fotos grandes. */
const parallel = 3;
const isImage = (file: File) => file.type.startsWith("image/") || /\.(heic|heif|avif)$/i.test(file.name);
const hasFiles = (event: { dataTransfer: DataTransfer | null }) => Boolean(event.dataTransfer?.types.includes("Files"));

export function PhotoManager({ propertyId, initial, publicBase }: {
  propertyId: string;
  initial: { path: string; url: string }[];
  publicBase: string;
}) {
  const [items, setItems] = useState<Item[]>(() => initial.map((p) => ({ ...p, key: p.path, name: "", status: "done" })));
  const [removed, setRemoved] = useState<{ item: Item; index: number } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const current = useRef(items);
  const queue = useRef<Job[]>([]);
  const running = useRef(0);
  const depth = useRef(0);
  const previews = useRef<string[]>([]);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    // Con el dedo hay que mantener apretado: así deslizar sigue moviendo la página.
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function update(next: (list: Item[]) => Item[]) {
    current.current = next(current.current);
    setItems(current.current);
  }
  const patch = (key: string, changes: Partial<Item>) =>
    update((list) => list.map((item) => (item.key === key ? { ...item, ...changes } : item)));

  useEffect(() => {
    // Si una foto se suelta fuera de la zona, el navegador no tiene que abrirla y perder el formulario.
    const block = (event: globalThis.DragEvent) => { if (hasFiles(event)) event.preventDefault(); };
    window.addEventListener("dragover", block);
    window.addEventListener("drop", block);
    const urls = previews.current;
    return () => {
      window.removeEventListener("dragover", block);
      window.removeEventListener("drop", block);
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  async function upload(job: Job) {
    // La quitaron antes de que le llegara el turno.
    if (!current.current.some((item) => item.key === job.key)) return;
    try {
      const type = job.path.endsWith(".webp") ? "image/webp" : "image/jpeg";
      const [blob, { createClient }] = await Promise.all([
        shrinkImage(job.file, maxSide, type, 0.8),
        import("@supabase/supabase-js"),
      ]);
      const url = URL.createObjectURL(blob);
      previews.current.push(url);
      patch(job.key, { url });
      const storage = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)
        .storage.from("gp-photos");
      const { error } = await storage.uploadToSignedUrl(job.path, job.token, blob, { contentType: type, cacheControl: "31536000" });
      if (error) throw error;
      patch(job.key, { status: "done", path: job.path, url: url || publicBase + job.path, file: undefined });
    } catch {
      patch(job.key, { status: "error" });
    }
  }

  function pump() {
    while (running.current < parallel && queue.current.length) {
      const job = queue.current.shift()!;
      running.current++;
      void upload(job).finally(() => { running.current--; pump(); });
    }
  }

  async function send(list: { key: string; file: File }[]) {
    for (let start = 0; start < list.length; start += 12) {
      const batch = list.slice(start, start + 12);
      try {
        const signed = await createUploadUrls(propertyId, batch.length, preferredType() === "image/webp" ? "webp" : "jpg");
        if ("error" in signed) throw new Error(signed.error);
        queue.current.push(...batch.map((entry, i) => ({ ...entry, ...signed.uploads[i] })));
        pump();
      } catch (e) {
        if (e instanceof Error && e.message.startsWith("Modo")) setNotice(e.message);
        batch.forEach((entry) => patch(entry.key, { status: "error" }));
      }
    }
  }

  function add(files: FileList | null) {
    if (!files?.length) return;
    const images = Array.from(files).filter(isImage);
    const list = images.slice(0, Math.max(0, maxPhotos - current.current.length))
      .map((file) => ({ key: crypto.randomUUID(), file }));
    const notes: string[] = [];
    if (images.length < files.length) notes.push("Solo se pueden subir fotos: el resto de los archivos se ignoró.");
    if (images.length > list.length) notes.push("Cada propiedad admite hasta " + maxPhotos + " fotos: " + (images.length - list.length) + " quedaron afuera.");
    setNotice(notes.join(" ") || null);
    setRemoved(null);
    update((all) => [...all, ...list.map(({ key, file }): Item => ({ key, file, name: file.name, status: "uploading" }))]);
    if (input.current) input.current.value = "";
    void send(list);
  }

  function retry(item: Item) {
    if (!item.file) return;
    patch(item.key, { status: "uploading" });
    void send([{ key: item.key, file: item.file }]);
  }

  function remove(item: Item) {
    // A mitad de la subida no se ofrece deshacer: la foto se vuelve a elegir.
    setRemoved(item.status === "uploading" ? null : { item, index: current.current.indexOf(item) });
    update((list) => list.filter((other) => other.key !== item.key));
  }

  function restore() {
    if (!removed || current.current.length >= maxPhotos) return;
    update((list) => list.toSpliced(removed.index, 0, removed.item));
    setRemoved(null);
  }

  function move(key: string, to: string) {
    if (key === to) return;
    update((list) => arrayMove(list, list.findIndex((i) => i.key === key), list.findIndex((i) => i.key === to)));
  }

  const onDragOver = ({ active, over: target }: DragOverEvent) => { if (target) move(String(active.id), String(target.id)); };

  const zone = {
    onDragEnter: (e: DragEvent) => { if (hasFiles(e)) { e.preventDefault(); depth.current++; setOver(true); } },
    onDragLeave: (e: DragEvent) => { if (hasFiles(e) && --depth.current <= 0) setOver(false); },
    onDragOver: (e: DragEvent) => { if (hasFiles(e)) e.preventDefault(); },
    onDrop: (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth.current = 0;
      setOver(false);
      add(e.dataTransfer.files);
    },
  };

  const uploading = items.filter((item) => item.status === "uploading").length;
  const failed = items.filter((item) => item.status === "error").length;
  const full = items.length >= maxPhotos;
  const lifted = items.find((item) => item.key === dragging);
  const picker = (
    <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/avif" multiple
      onChange={(e) => add(e.target.files)} />
  );

  return (
    <fieldset className="photos" aria-busy={uploading > 0} data-over={over || undefined} {...zone}>
      <legend>Fotos</legend>
      {items.map((item) => item.path && <input key={item.key} type="hidden" name="photos" value={item.path} />)}

      {items.length === 0 ? (
        <label className="photo-drop">
          {picker}
          <LuImagePlus size={34} aria-hidden="true" />
          <strong>{over ? "Soltalas acá" : "Agregar fotos"}</strong>
          <span><span className="on-mouse">Arrastralas hasta acá o hacé clic para elegirlas</span><span className="on-touch">Tocá para elegirlas o sacarlas con la cámara</span></span>
          <small>Hasta {maxPhotos}, del peso que sean. Se achican solas.</small>
        </label>
      ) : (
        <>
          <p className="photo-status">
            <span aria-live="polite">
              {uploading ? "Subiendo " + uploading + (uploading === 1 ? " foto…" : " fotos…") : items.length + " de " + maxPhotos + " fotos"}
            </span>
            {items.length > 1 && <span className="hint">
              <span className="on-mouse">Arrastralas para ordenarlas.</span><span className="on-touch">Mantené apretada una para moverla.</span> La primera es la portada.
            </span>}
          </p>
          <DndContext id="fotos" sensors={sensors} collisionDetection={closestCenter}
            measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
            accessibility={{
              screenReaderInstructions: { draggable: "Para mover la foto, apretá la barra espaciadora, usá las flechas y volvé a apretarla para soltarla." },
              announcements: {
                onDragStart: () => "Foto levantada.",
                onDragOver: ({ over: target }) => target ? "Posición " + (current.current.findIndex((i) => i.key === target.id) + 1) + "." : undefined,
                onDragEnd: ({ active }) => "Foto soltada en la posición " + (current.current.findIndex((i) => i.key === active.id) + 1) + ".",
                onDragCancel: () => "Se canceló el movimiento.",
              },
            }}
            onDragStart={({ active }) => setDragging(String(active.id))}
            onDragOver={onDragOver}
            onDragEnd={() => setDragging(null)}
            onDragCancel={() => setDragging(null)}>
            <SortableContext items={items.map((item) => item.key)}>
              <ol className="photo-grid">
                {items.map((item, index) => (
                  <Tile key={item.key} item={item} index={index}
                    onCover={() => move(item.key, current.current[0].key)} onRemove={() => remove(item)} onRetry={() => retry(item)} />
                ))}
                {!full && (
                  <li className="photo-add">
                    <label>{picker}<LuImagePlus size={24} aria-hidden="true" /><span>{over ? "Soltalas acá" : "Agregar fotos"}</span></label>
                  </li>
                )}
              </ol>
            </SortableContext>
            <DragOverlay>
              {lifted && <div className="photo-lifted">{lifted.url && <img src={lifted.url} alt="" />}</div>}
            </DragOverlay>
          </DndContext>
        </>
      )}

      {removed && (
        <p className="photo-undo" role="status">Quitaste una foto. <button type="button" onClick={restore}>Deshacer</button></p>
      )}
      {failed > 0 && (
        <p role="alert" className="feedback error">
          {failed === 1 ? "Una foto no se subió" : failed + " fotos no se subieron"} y no se va a guardar. Reintentá o quitala de la lista.
        </p>
      )}
      {notice && <p role="alert" className="feedback error">{notice}</p>}
      {items.length > 0 && <p className="hint">Los cambios en las fotos se aplican al guardar la propiedad.</p>}
    </fieldset>
  );
}

function Tile({ item, index, onCover, onRemove, onRetry }: {
  item: Item; index: number; onCover: () => void; onRemove: () => void; onRetry: () => void;
}) {
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, isDragging } = useSortable({ id: item.key });
  const label = "foto " + (index + 1);
  return (
    <li ref={setNodeRef} className={index === 0 ? "is-cover" : undefined} data-status={item.status} data-dragging={isDragging || undefined}>
      <div ref={setActivatorNodeRef} className="photo-handle" {...attributes} {...listeners} aria-label={"Mover la " + label}>
        {item.url ? <img src={item.url} alt={"Foto " + (index + 1)} draggable={false} /> : <span className="photo-name">{item.name}</span>}
      </div>
      {item.status === "uploading" && <span className="photo-progress" aria-label={"Subiendo la " + label} />}
      {item.status === "error" && (
        <div className="photo-failed">
          <span>No se subió</span>
          <button type="button" onClick={onRetry}><LuRotateCw size={14} aria-hidden="true" /> Reintentar</button>
        </div>
      )}
      {index === 0 && <span className="cover-tag">Portada</span>}
      {index > 0 && item.status === "done" && (
        <button type="button" className="photo-btn cover" onClick={onCover} aria-label={"Usar la " + label + " de portada"} title="Usar de portada">
          <LuStar size={16} aria-hidden="true" />
        </button>
      )}
      <button type="button" className="photo-btn remove" onClick={onRemove} aria-label={"Quitar la " + label} title="Quitar">
        <LuX size={17} aria-hidden="true" />
      </button>
    </li>
  );
}
