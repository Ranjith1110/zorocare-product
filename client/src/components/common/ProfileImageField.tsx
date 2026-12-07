import { useRef, useState } from 'react';
import type { ChangeEvent, FC, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { FiTrash2, FiUpload, FiUser } from 'react-icons/fi';

import ProfileImageCropper from './ProfileImageCropper';
import { PROFILE_IMAGE_TYPES, initialsOf, validateProfileImage } from './profileImage';

interface ProfileImageFieldProps {
  /** Name used for the default initials avatar. */
  name: string;
  /** Cropped photo as a data URL, or an empty string / null for none. */
  value: string | null;
  onChange: (dataUrl: string) => void;
  label?: string;
  /** Extra helper text under the buttons (e.g. persistence notes). */
  note?: ReactNode;
}

/**
 * Optional profile photo control: preview or initials avatar, upload, change and remove, with file
 * type / size validation and the shared crop dialog. Image handling mirrors the dependent profile photo.
 */
const ProfileImageField: FC<ProfileImageFieldProps> = ({ name, value, onChange, label = 'Profile Photo', note }) => {
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const initials = initialsOf(name);

  const pick = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const problem = validateProfileImage(file);
    if (problem) {
      setError(problem);
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setError('');
      setCropSrc(reader.result as string);
    };
    reader.onerror = () => setError('Could not read that file. Please try another image.');
    reader.readAsDataURL(file);
  };

  return (
    <div data-tour="profile-image-field" className="flex items-center gap-4 rounded-xl border border-line bg-surface-2 p-3.5">
      {value ? (
        <img src={value} alt={`${name || 'Admin'} profile preview`} className="h-16 w-16 shrink-0 rounded-full border-2 border-primary/30 object-cover" />
      ) : (
        <span
          role="img"
          aria-label={initials ? `Default avatar with initials ${initials}` : 'Default avatar'}
          className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-brand-soft text-[20px] font-bold text-brand"
        >
          {initials || <FiUser className="h-7 w-7" />}
        </span>
      )}

      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-semibold text-fg">
          {label} <span className="font-medium text-fg-subtle">(Optional)</span>
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-[12px] font-semibold text-brand shadow-xs transition-colors hover:bg-brand-soft"
          >
            <FiUpload className="h-3.5 w-3.5" />
            {value ? 'Change photo' : 'Upload photo'}
          </button>
          {value && (
            <button
              type="button"
              onClick={() => {
                onChange('');
                setError('');
              }}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 text-[12px] font-semibold text-red-600 transition-colors hover:bg-red-50"
            >
              <FiTrash2 className="h-3.5 w-3.5" />
              Remove
            </button>
          )}
        </div>
        <p className="mt-1.5 text-[11px] text-fg-subtle">JPEG, PNG or WebP, up to 5MB.</p>
        {note && <div className="mt-1 text-[11px] leading-snug text-fg-muted">{note}</div>}
        {error && <p role="alert" className="mt-1 text-[12px] font-semibold text-red-600">{error}</p>}
        <input ref={inputRef} type="file" accept={PROFILE_IMAGE_TYPES.join(',')} onChange={pick} className="sr-only" tabIndex={-1} aria-label={`${label} file`} />
      </div>

      {cropSrc &&
        createPortal(
          <ProfileImageCropper
            src={cropSrc}
            onCancel={() => setCropSrc(null)}
            onApply={(url) => {
              onChange(url);
              setCropSrc(null);
            }}
          />,
          document.body,
        )}
    </div>
  );
};

export default ProfileImageField;
