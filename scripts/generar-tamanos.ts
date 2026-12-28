// Genera las copias chicas que falten de las fotos ya cargadas. Se puede repetir: no toca las originales
// ni las copias que ya existen.
//   node scripts/generar-tamanos.ts            muestra qué falta
//   node scripts/generar-tamanos.ts --aplicar  lo genera
import nextEnv from "@next/env";
import { createClient } from "@supabase/supabase-js";
import { withSizes } from "../lib/photo-sizes.ts";
import { savePhotoSizes } from "../lib/save-photo-sizes.ts";

nextEnv.loadEnvConfig(process.cwd(), true);
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
const bucket = db.storage.from("gp-photos");

const { data: rows, error } = await db.from("gp_photos").select("path");
if (error) throw error;
const folders = [...new Set(["sitio", ...rows.map(({ path }) => path.split("/")[0])])];
const stored = new Set((await Promise.all(folders.map(async (folder) => {
  const { data, error } = await bucket.list(folder, { limit: 1000 });
  if (error) throw error;
  if (data.length === 1000) throw new Error("La carpeta " + folder + " tiene demasiados archivos para revisarla entera");
  return data.map((file) => folder + "/" + file.name);
}))).flat());

const site = ["sitio/portada.webp", "sitio/equipo.webp"].filter((path) => stored.has(path));
const photos = [...rows.map(({ path }) => path as string), ...site];
const pending = photos.filter((path) => withSizes(path).some((file) => !stored.has(file)));
console.log(photos.length + " fotos, " + pending.length + " sin todos los tamaños");

if (process.argv.includes("--aplicar")) {
  let failed = 0;
  const queue = [...pending];
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let path = queue.shift(); path; path = queue.shift()) {
      try {
        const { data, error } = await bucket.download(path);
        if (error) throw error;
        await savePhotoSizes(bucket, path, Buffer.from(await data.arrayBuffer()), path.startsWith("sitio/") ? "3600" : undefined);
      } catch (e) {
        failed++;
        console.error("Falló " + path, e);
      }
    }
  }));
  console.log(pending.length - failed + " generadas, " + failed + " con error");
  if (failed) process.exitCode = 1;
}
