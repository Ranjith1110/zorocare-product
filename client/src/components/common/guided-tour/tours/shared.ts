import type { GuidedTourStep } from '../tourTypes';

/** Steps that describe the navigation chrome. Every portal shares the same anchors, so one definition serves all five. */
export const navStep = (description: string): GuidedTourStep => ({
    id: 'nav',
    target: ['nav-desktop', 'nav-bottom'],
    title: 'Your navigation',
    description,
    placement: 'bottom',
});

export const notificationsStep: GuidedTourStep = {
    id: 'notifications',
    target: 'notifications',
    title: 'Notifications',
    description: 'Alerts and updates for your account appear here.',
    placement: 'bottom',
    optional: true,
};

export const profileStep: GuidedTourStep = {
    id: 'profile',
    target: ['account-menu', 'account-mobile', 'nav-more'],
    title: 'Your account menu',
    description: 'Your profile, the theme setting, the Guided Tour and Sign Out all live in this menu.',
    placement: 'bottom',
};

export const themeStep: GuidedTourStep = {
    id: 'theme',
    target: 'theme-selector',
    title: 'Light, Dark or System',
    description: 'Choose how ZoroCare looks. System follows your device. Your choice applies everywhere and is remembered.',
    openVia: ['account-menu', 'account-mobile', 'nav-more'],
    closeVia: ['more-close', 'account-menu'],
    placement: 'left',
};

export const launcherStep: GuidedTourStep = {
    id: 'launcher',
    target: 'tour-launcher',
    title: 'Tours are always here',
    description: 'Open Guided Tour from this menu to replay this overview or take a tour of any module you can access.',
    openVia: ['account-menu', 'account-mobile', 'nav-more'],
    closeVia: ['more-close', 'account-menu'],
    placement: 'left',
};

export const welcomeStep = (title: string, description: string): GuidedTourStep => ({ id: 'welcome', title, description });
