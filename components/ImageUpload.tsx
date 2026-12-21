import React, { useContext, useRef, useState } from 'react';
import { FaCamera, FaTrashAlt } from 'react-icons/fa';
import { LanguageContext } from '../contexts/LanguageContext';
import { compressImage } from '../utils/image';
import Bi from './Bi';

interface ImageUploadProps {
  photos: string[];
  setPhotos: React.Dispatch<React.SetStateAction<string[]>>;
}

export const MAX_PHOTOS = 6;

const ImageUpload: React.FC<ImageUploadProps> = ({ photos, setPhotos }) => {
  const { tr } = useContext(LanguageContext);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [processing, setProcessing] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const remainingSlots = MAX_PHOTOS - photos.length - processing;

  const addFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList)
      .filter((file) => file.type.startsWith('image/') || /\.(heic|heif)$/i.test(file.name))
      .slice(0, Math.max(0, remainingSlots));
    if (files.length === 0) return;

    setError(null);
    setProcessing((count) => count + files.length);
    let failed = false;
    for (const file of files) {
      try {
        const dataUrl = await compressImage(file);
        setPhotos((prev) => (prev.length >= MAX_PHOTOS ? prev : [...prev, dataUrl]));
      } catch {
        failed = true;
      } finally {
        setProcessing((count) => count - 1);
      }
    }
    if (failed) setError(tr('photoReadError'));
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) void addFiles(event.target.files);
    // 清空，讓同一張照片刪除後還能再選
    event.target.value = '';
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragOver(false);
    if (event.dataTransfer.files.length) void addFiles(event.dataTransfer.files);
  };

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        if (remainingSlots > 0) setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
      className={`rounded-md transition-shadow ${dragOver ? 'ring-2 ring-ink ring-offset-4 ring-offset-mark' : ''}`}
    >
      <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 xl:grid-cols-6">
        {photos.map((photo, index) => (
          <li key={`${index}-${photo.length}`} className="relative">
            <img src={photo} alt={tr('photoLabel', { n: index + 1 })} className="aspect-square w-full rounded-md border border-rule bg-desk object-cover" />
            <span className="absolute bottom-1.5 left-1.5 rounded-[3px] bg-ink/80 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-white">
              {index + 1}
            </span>
            <button
              type="button"
              onClick={() => setPhotos((prev) => prev.filter((_, i) => i !== index))}
              aria-label={`${tr('deletePhoto')} ${index + 1}`}
              title={tr('deletePhoto')}
              className="absolute right-1.5 top-1.5 grid h-9 w-9 place-items-center rounded-full bg-white/95 text-fail-deep shadow ring-1 ring-ink/10 transition-colors hover:bg-fail hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
            >
              <FaTrashAlt aria-hidden className="h-3.5 w-3.5" />
            </button>
          </li>
        ))}

        {Array.from({ length: processing }).map((_, index) => (
          <li
            key={`processing-${index}`}
            className="grid aspect-square place-items-center rounded-md border border-dashed border-rule-strong bg-desk px-2 text-center text-xs text-ink-soft"
          >
            <span className="animate-pulse">{tr('processingPhotos')}</span>
          </li>
        ))}

        {remainingSlots > 0 && (
          <li>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex aspect-square w-full flex-col items-center justify-center gap-2 rounded-md border-2 border-dashed border-rule-strong bg-white px-2 text-center text-ink-soft transition-colors hover:border-ink hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-mark"
            >
              <FaCamera aria-hidden className="h-6 w-6" />
              <span className="text-sm font-semibold leading-tight">
                <Bi k={dragOver ? 'dropPhotosHere' : 'addPhotos'} />
              </span>
              <span className="text-xs tabular-nums">
                {photos.length}/{MAX_PHOTOS}
              </span>
            </button>
          </li>
        )}
      </ul>

      <input ref={fileInputRef} type="file" accept="image/*" multiple onChange={handleFileChange} className="hidden" />

      {error && (
        <p role="alert" className="mt-3 text-sm font-medium text-fail-deep">
          {error}
        </p>
      )}
      {photos.length >= MAX_PHOTOS && <p className="mt-3 text-sm text-ink-soft">{tr('photoLimitReached')}</p>}
    </div>
  );
};

export default ImageUpload;
