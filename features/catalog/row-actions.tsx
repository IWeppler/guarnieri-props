"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { LuEllipsis, LuEye, LuEyeOff, LuPencil, LuTrash2 } from "react-icons/lu";
import { AlertDialog, DropdownMenu } from "radix-ui";
import { deletePropertyFromList, setPublished } from "./actions";

export function RowActions({ id, title, published }: { id: string; title: string; published: boolean }) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function togglePublished() {
    startTransition(() => setPublished(id, !published));
  }

  function remove() {
    setError("");
    startTransition(async () => {
      const result = await deletePropertyFromList(id);
      if (result.error) setError(result.error); else setConfirming(false);
    });
  }

  return (
    <>
      <DropdownMenu.Root modal={false}>
        <DropdownMenu.Trigger className="icon-button" aria-label={"Acciones para " + title} disabled={pending}>
          <LuEllipsis size={18} />
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content className="menu-content" align="end" sideOffset={6}>
            <DropdownMenu.Item className="menu-item" asChild>
              <Link href={"/panel/propiedades/" + id}><LuPencil size={15} aria-hidden="true" /> Editar</Link>
            </DropdownMenu.Item>
            <DropdownMenu.Item className="menu-item" onSelect={togglePublished}>
              {published ? <LuEyeOff size={15} aria-hidden="true" /> : <LuEye size={15} aria-hidden="true" />}
              {published ? "Ocultar del sitio" : "Publicar"}
            </DropdownMenu.Item>
            <DropdownMenu.Separator className="menu-separator" />
            <DropdownMenu.Item className="menu-item danger" onSelect={() => setConfirming(true)}>
              <LuTrash2 size={15} aria-hidden="true" /> Eliminar
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>

      <AlertDialog.Root open={confirming} onOpenChange={(open) => { if (!pending) { setConfirming(open); setError(""); } }}>
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="dialog-overlay" />
          <AlertDialog.Content className="dialog-content">
            <AlertDialog.Title className="dialog-title">¿Eliminar esta propiedad?</AlertDialog.Title>
            <AlertDialog.Description className="muted">
              Se borran «{title}» y todas sus fotos. No se puede deshacer.
            </AlertDialog.Description>
            {error && <p role="alert" className="feedback error">{error}</p>}
            <div className="dialog-actions">
              <AlertDialog.Cancel className="btn btn-ghost" disabled={pending}>Cancelar</AlertDialog.Cancel>
              <button type="button" className="btn btn-danger" onClick={remove} disabled={pending}>
                {pending ? "Eliminando…" : "Eliminar"}
              </button>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </>
  );
}
