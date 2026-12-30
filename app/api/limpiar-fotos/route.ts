import { loosePhotos } from "@/lib/photo-sizes";
import { adminDb, demoMode } from "@/lib/supabase";

const page = 1000;
/** Margen para quien está cargando una propiedad y todavía no la guardó. */
const graceMs = 2 * 24 * 60 * 60 * 1000;

type Db = ReturnType<typeof adminDb>;

async function usedPaths(db: Db) {
  const used = new Set<string>();
  for (const [table, column] of [["gp_photos", "path"], ["gp_properties", "cover_path"]] as const) {
    for (let from = 0; ; from += page) {
      const { data, error } = await db.from(table).select(column).order("id").range(from, from + page - 1);
      if (error) throw error;
      for (const row of data as unknown as Record<string, string | null>[]) if (row[column]) used.add(row[column]);
      if (data.length < page) break;
    }
  }
  return used;
}

async function listAll(db: Db, folder: string) {
  const files = [];
  for (let offset = 0; ; offset += page) {
    const { data, error } = await db.storage.from("gp-photos").list(folder, { limit: page, offset });
    if (error) throw error;
    files.push(...data);
    if (data.length < page) return files;
  }
}

/**
 * Llamado una vez por semana por el cron de Vercel (ver vercel.json).
 * Borra las fotos que se subieron pero nunca se guardaron en una propiedad.
 * Con ?simular=1 solo informa cuáles borraría.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret && process.env.NODE_ENV === "production") {
    return Response.json({ error: "Falta configurar CRON_SECRET" }, { status: 500 });
  }
  if (secret && request.headers.get("authorization") !== "Bearer " + secret) {
    return Response.json({ error: "No autorizado" }, { status: 401 });
  }
  if (demoMode) return Response.json({ ok: true, demo: true });

  try {
    const db = adminDb();
    const files: { path: string; created: string }[] = [];
    // Hasta cuatro carpetas en paralelo. Los archivos sueltos en la raíz tienen id.
    const folders = (await listAll(db, "")).filter((folder) => !folder.id);
    for (let i = 0; i < folders.length; i += 4) {
      const batch = folders.slice(i, i + 4);
      const pages = await Promise.all(batch.map((folder) => listAll(db, folder.name)));
      for (const [index, pageFiles] of pages.entries()) {
        for (const file of pageFiles) {
          if (file.created_at) files.push({ path: batch[index].name + "/" + file.name, created: file.created_at });
        }
      }
    }
    // Se lee después de listar: una foto que se guarde mientras tanto ya figura en uso.
    const used = await usedPaths(db);
    // Sin ninguna foto en uso, lo más probable es que haya fallado la lectura: no se borra nada.
    if (!used.size) return Response.json({ ok: true, deleted: 0, skipped: "Sin fotos en uso" });

    const loose = loosePhotos(files, used, new Date(Date.now() - graceMs));
    if (new URL(request.url).searchParams.has("simular")) {
      return Response.json({ ok: true, simulated: true, files: files.length, loose }, { headers: { "cache-control": "no-store" } });
    }
    for (let i = 0; i < loose.length; i += 500) {
      const { error } = await db.storage.from("gp-photos").remove(loose.slice(i, i + 500));
      if (error) throw error;
    }
    return Response.json({ ok: true, deleted: loose.length }, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : String((error as { message?: string })?.message ?? error);
    console.error("limpiar-fotos", message);
    return Response.json({ ok: false, error: message }, { status: 500 });
  }
}
