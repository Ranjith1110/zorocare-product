/** Message of a caught value, or '' when it is not an Error (callers supply their own fallback text). */
export const errorMessage = (err: unknown): string => (err instanceof Error ? err.message : '');
