import { useEffect, useState } from 'react';

export function usePortalMenu(pathname: string) {
    const [state, setState] = useState({ pathname, mobile: false, profile: false });
    if (state.pathname !== pathname) {
        setState({ pathname, mobile: false, profile: false });
    }

    useEffect(() => {
        if (!state.mobile) return;
        const previous = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => { document.body.style.overflow = previous; };
    }, [state.mobile]);
    useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

    return {
        isMobileMenuOpen: state.mobile,
        isProfileMenuOpen: state.profile,
        setIsMobileMenuOpen: (mobile: boolean) => setState(previous => ({ ...previous, mobile })),
        setIsProfileMenuOpen: (profile: boolean) => setState(previous => ({ ...previous, profile })),
    };
}
