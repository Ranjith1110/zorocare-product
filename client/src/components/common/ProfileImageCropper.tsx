import { useCallback, useState } from 'react';
import type { FC } from 'react';
import Cropper from 'react-easy-crop';
import type { Area, Point } from 'react-easy-crop';
import { FiCheckCircle, FiCrop, FiLoader, FiMinus, FiPlus, FiX } from 'react-icons/fi';

import { getCroppedImg } from './profileImage';

interface ProfileImageCropperProps {
  /** Data URL of the selected photo. */
  src: string;
  onCancel: () => void;
  /** Receives the cropped 400x400 JPEG data URL. */
  onApply: (dataUrl: string) => void;
}

/**
 * Round crop dialog with drag-to-reposition, zoom slider / buttons and keyboard nudging.
 * Uses the app's shared modal classes, so it traps focus, closes on Escape and goes full-screen on phones.
 */
const ProfileImageCropper: FC<ProfileImageCropperProps> = ({ src, onCancel, onApply }) => {
  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState<Area | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const onCropComplete = useCallback((_a: Area, pixels: Area) => setArea(pixels), []);
  const clamp = (z: number) => Math.min(3, Math.max(1, +z.toFixed(2)));

  const apply = async () => {
    if (!area) return;
    setBusy(true);
    setError('');
    try {
      onApply(await getCroppedImg(src, area));
    } catch {
      setError('Failed to crop the image. Please try again.');
      setBusy(false);
    }
  };

  return (
    <div role="dialog" aria-modal="true" aria-label="Crop profile photo" className="zc-modal-overlay zc-modal-full z-[70] animate-in fade-in duration-200">
      <div className="flex w-full max-w-md flex-col gap-4 rounded-xl border border-line bg-surface p-4 shadow-lg animate-in zoom-in-95 duration-200 max-sm:max-h-full max-sm:overflow-y-auto sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand"><FiCrop className="h-4 w-4" /></span>
            <div className="min-w-0">
              <h3 className="font-heading text-[16px] font-bold text-fg">Crop Profile Photo</h3>
              <p className="text-[12px] text-fg-muted">Drag to reposition, zoom to fit</p>
            </div>
          </div>
          <button type="button" aria-label="Close" data-zc-close onClick={onCancel} className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-fg-subtle transition-colors hover:bg-surface-2 hover:text-fg">
            <FiX className="h-5 w-5" />
          </button>
        </div>

        <div className="relative h-72 w-full overflow-hidden rounded-xl bg-ink max-sm:h-[min(55dvh,22rem)]" data-testid="crop-area">
          <Cropper
            image={src}
            crop={crop}
            zoom={zoom}
            minZoom={1}
            maxZoom={3}
            aspect={1}
            cropShape="round"
            showGrid={false}
            onCropChange={setCrop}
            onZoomChange={(z) => setZoom(clamp(z))}
            onCropComplete={onCropComplete}
          />
        </div>

        <div className="flex items-center gap-2.5 px-1">
          <button type="button" aria-label="Zoom out" onClick={() => setZoom((z) => clamp(z - 0.2))} className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-line text-fg-muted hover:bg-surface-2">
            <FiMinus className="h-4 w-4" />
          </button>
          <input
            type="range"
            aria-label="Zoom"
            min={1}
            max={3}
            step={0.05}
            value={zoom}
            onChange={(e) => setZoom(clamp(Number(e.target.value)))}
            className="h-10 w-full cursor-pointer accent-primary"
          />
          <button type="button" aria-label="Zoom in" onClick={() => setZoom((z) => clamp(z + 0.2))} className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-line text-fg-muted hover:bg-surface-2">
            <FiPlus className="h-4 w-4" />
          </button>
        </div>

        {error && <p role="alert" className="text-[12px] font-semibold text-red-600">{error}</p>}

        <div className="flex flex-col-reverse gap-2 border-t border-line pt-3 sm:flex-row sm:justify-end">
          <button type="button" onClick={onCancel} className="min-h-11 rounded-xl px-4 text-[13px] font-semibold text-fg-muted transition-colors hover:bg-surface-2">
            Cancel
          </button>
          <button
            type="button"
            disabled={busy || !area}
            onClick={apply}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-primary px-5 text-[13px] font-semibold text-white shadow-sm transition-colors hover:bg-primary-hover disabled:opacity-60"
          >
            {busy ? <FiLoader className="h-4 w-4 animate-spin" /> : <FiCheckCircle className="h-4 w-4" />}
            {busy ? 'Cropping...' : 'Apply Crop'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProfileImageCropper;
