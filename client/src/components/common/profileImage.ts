import type { Area } from 'react-easy-crop';

/** Accepted profile photo types and the maximum source file size (same 5 MB limit as dependents). */
export const PROFILE_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const PROFILE_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const PROFILE_IMAGE_OUTPUT_SIZE = 400;

/** Returns a user-facing error, or `null` when the file is acceptable. */
export const validateProfileImage = (file: File): string | null => {
  if (!PROFILE_IMAGE_TYPES.includes(file.type)) return 'Please choose a JPEG, PNG or WebP image.';
  if (file.size > PROFILE_IMAGE_MAX_BYTES) return 'Image must be smaller than 5MB.';
  return null;
};

/** Initials for the default avatar: first letters of the first two words of a name. */
export const initialsOf = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '';
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
};

/** Renders the cropped area onto a 400x400 canvas and returns a JPEG data URL (same output as dependents). */
export const getCroppedImg = (imageSrc: string, pixelCrop: Area): Promise<string> =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = PROFILE_IMAGE_OUTPUT_SIZE;
      canvas.height = PROFILE_IMAGE_OUTPUT_SIZE;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Could not initialize canvas context'));
        return;
      }
      ctx.drawImage(image, pixelCrop.x, pixelCrop.y, pixelCrop.width, pixelCrop.height, 0, 0, PROFILE_IMAGE_OUTPUT_SIZE, PROFILE_IMAGE_OUTPUT_SIZE);
      resolve(canvas.toDataURL('image/jpeg', 0.9));
    };
    image.onerror = (err) => reject(err);
    image.src = imageSrc;
  });
