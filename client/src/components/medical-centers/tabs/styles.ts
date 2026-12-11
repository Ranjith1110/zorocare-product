export const inputClass = 'rounded-lg border border-line bg-surface px-3 py-2 text-sm text-fg';
export const formatSize = (bytes: number) => bytes >= 1048576 ? (bytes / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(bytes / 1024)) + ' KB';
