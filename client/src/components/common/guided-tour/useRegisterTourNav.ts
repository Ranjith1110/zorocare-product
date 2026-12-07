import { useEffect } from 'react';
import { useGuidedTour } from './tourContext';

/**
 * Called by each portal navbar with the links it already permission-filtered. The tour system
 * offers a module only when its route is in this list, so permissions are never re-implemented.
 */
export const useRegisterTourNav = (paths: string[]) => {
    const tour = useGuidedTour();
    const register = tour?.registerNav;
    const key = paths.join('|');
    useEffect(() => {
        register?.(key ? key.split('|') : []);
    }, [register, key]);
};
