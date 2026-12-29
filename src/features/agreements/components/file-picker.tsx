'use client';

import { Camera, CloudUpload } from 'lucide-react';
import { useId, useState } from 'react';
import { classNames } from '@/shared/lib/class-names';
import { FileInputButton } from './file-input-button';

interface FilePickerProps {
  /** Which requirement it is, so each control has its own name. */
  label: string;
  isDisabled?: boolean;
  onPick: (file: File) => void;
}

/** Drag, choose or take a photo. */
export function FilePicker({ label, isDisabled, onPick }: FilePickerProps) {
  const [isOver, setIsOver] = useState(false);
  const hintId = useId();
  const shared = { isDisabled: Boolean(isDisabled), describedBy: hintId, onPick };

  return (
    <div
      data-drop-zone
      onDragOver={(event) => {
        event.preventDefault();
        setIsOver(!isDisabled);
      }}
      onDragLeave={() => setIsOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setIsOver(false);
        const [file] = event.dataTransfer.files;
        if (file && !isDisabled) onPick(file);
      }}
      className={classNames(
        'flex flex-col items-center gap-3 rounded-control border border-dashed p-[min(1rem,4vw)] text-center',
        isOver ? 'border-primary bg-violet' : 'border-control bg-field',
      )}
    >
      <span aria-hidden className="grid size-12 place-items-center rounded-full bg-white text-primary">
        <CloudUpload className="size-6" />
      </span>
      <p id={hintId} className="text-sm text-muted">
        <span className="pointer-coarse:hidden">Arrastra el archivo aquí. </span>
        <span className="hidden pointer-coarse:inline">Toca para tomar foto o subir archivo. </span>
        PDF, JPG o PNG, máximo 10 MB.
      </p>
      <div className="flex w-full flex-wrap justify-center gap-2">
        <FileInputButton text="Elegir archivo" name={`Elegir archivo: ${label}`} {...shared} />
        <FileInputButton text="Tomar foto" name={`Tomar foto: ${label}`} icon={Camera} isCamera {...shared} />
      </div>
    </div>
  );
}
