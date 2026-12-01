import { useEffect, useState } from 'react';

interface Result<T, K> { key: K; version: number; data?: T; error?: string }

export function memberError(error: unknown) {
    return error instanceof Error ? error.message : 'The request could not be completed. Please try again.';
}

export function useMemberData<T, K>(load: (key: K, signal: AbortSignal) => Promise<T>, key: K, enabled = true) {
    const [version, setVersion] = useState(0);
    const [result, setResult] = useState<Result<T, K>>();
    useEffect(() => {
        if (!enabled) return;
        const controller = new AbortController();
        void load(key, controller.signal).then(data => {
            if (!controller.signal.aborted) setResult({ key, version, data });
        }).catch((error: unknown) => {
            if (!controller.signal.aborted) setResult({ key, version, error: memberError(error) });
        });
        return () => controller.abort();
    }, [load, key, version, enabled]);

    const current = enabled && result?.key === key && result?.version === version ? result : undefined;
    return {
        data: current?.data,
        error: current?.error,
        loading: enabled && !current,
        reload: () => setVersion(value => value + 1),
    };
}
