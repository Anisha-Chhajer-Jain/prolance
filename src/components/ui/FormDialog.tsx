"use client";

import { useEffect, useRef, type ReactNode } from "react";

type FormDialogProps = {
  children: ReactNode;
  labelledBy: string;
  onClose: () => void;
};

export default function FormDialog({ children, labelledBy, onClose }: FormDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={labelledBy}
      className="fixed inset-0 z-30 m-0 h-dvh max-h-none w-screen max-w-none border-0 bg-transparent p-4 backdrop:bg-slate-950/40 [open]:flex [open]:items-center [open]:justify-center [open]:overflow-y-auto"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      {children}
    </dialog>
  );
}
