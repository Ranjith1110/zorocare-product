import type { Permissions } from '../types/auth';

export function errorMessage(error: unknown, fallback: string) {
    return error instanceof Error ? error.message : fallback;
}

export function knownPermissions<T extends Permissions>(defaults: T, stored?: Permissions): T {
    const result = { ...defaults };
    for (const key in result) {
        Object.assign(result, { [key]: stored?.[key] === true });
    }
    return result;
}

export function setPermissionsTo<T extends Permissions>(defaults: T, enabled: boolean): T {
    const result = { ...defaults };
    for (const key in result) Object.assign(result, { [key]: enabled });
    return result;
}

export async function readLogo(file: File): Promise<string> {
    if (file.size > 5 * 1024 * 1024 || !/^image\/(png|jpeg|gif|webp|avif)$/.test(file.type)) {
        throw new Error('Use a PNG, JPEG, GIF, WebP or AVIF logo of 5 MB or less.');
    }
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Unable to read the logo.'));
        reader.onerror = () => reject(new Error('Unable to read the logo.'));
        reader.readAsDataURL(file);
    });
}
