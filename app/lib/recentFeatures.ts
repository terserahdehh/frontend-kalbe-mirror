// Utility to track recently accessed features

type RecentFeature = {
    name: string;
    icon: string;
    href: string;
    timestamp: number;
};

const MAX_RECENT_FEATURES = 4;
const STORAGE_KEY = 'recentFeatures';

// Feature definitions
const FEATURES: { [key: string]: Omit<RecentFeature, 'timestamp'> } = {
    '/ocr': {
        name: 'OCR',
        icon: 'ocr',
        href: '/ocr'
    },
    '/predict': {
        name: 'Prediksi',
        icon: 'chart',
        href: '/predict'
    },
    '/chatbot': {
        name: 'Chatbot',
        icon: 'chat',
        href: '/chatbot'
    },
    '/files': {
        name: 'Berkas',
        icon: 'file',
        href: '/files'
    },
    '/annotate': {
        name: 'Annotasi',
        icon: 'edit',
        href: '/annotate'
    },
    '/user_settings': {
        name: 'Settings',
        icon: 'settings',
        href: '/user_settings'
    },
    '/user_settings/change-password': {
        name: 'Ubah Password',
        icon: 'lock',
        href: '/user_settings/change-password'
    }
};

/**
 * Track a feature access
 */
export function trackFeatureAccess(pathname: string): void {
    if (typeof window === 'undefined') return;
    
    // Check if this path is a tracked feature
    const feature = FEATURES[pathname];
    if (!feature) return;

    try {
        // Get existing recent features
        const stored = localStorage.getItem(STORAGE_KEY);
        let recentFeatures: RecentFeature[] = stored ? JSON.parse(stored) : [];

        // Remove any existing entry for this feature
        recentFeatures = recentFeatures.filter(f => f.href !== pathname);

        // Add the feature to the beginning
        recentFeatures.unshift({
            ...feature,
            timestamp: Date.now()
        });

        // Keep only the most recent features
        recentFeatures = recentFeatures.slice(0, MAX_RECENT_FEATURES);

        // Save back to localStorage
        localStorage.setItem(STORAGE_KEY, JSON.stringify(recentFeatures));
    } catch (error) {
        console.error('Error tracking feature access:', error);
    }
}

/**
 * Get recent features
 */
export function getRecentFeatures(): RecentFeature[] {
    if (typeof window === 'undefined') return [];
    
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (!stored) return [];
        
        const features: RecentFeature[] = JSON.parse(stored);
        return features.slice(0, MAX_RECENT_FEATURES);
    } catch (error) {
        console.error('Error getting recent features:', error);
        return [];
    }
}

/**
 * Clear recent features
 */
export function clearRecentFeatures(): void {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(STORAGE_KEY);
}
