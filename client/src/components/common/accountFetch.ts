type Portal = 'admin' | 'superadmin' | 'corporate' | 'doctor' | 'user';

export function accountFetch(portal: Portal, url: string, options?: RequestInit) {
    const key = portal + '_token';
    const token = sessionStorage.getItem(key) || localStorage.getItem(key);
    const headers = new Headers(options?.headers);
    if (token) headers.set('Authorization', 'Bearer ' + token);
    return fetch(url, { ...options, headers });
}
