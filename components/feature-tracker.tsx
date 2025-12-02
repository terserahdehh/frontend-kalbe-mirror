"use client"

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { trackFeatureAccess } from '@/app/lib/recentFeatures';

/**
 * Component that tracks feature page visits
 * Add this to any page that should be tracked in recent features
 */
export function FeatureTracker() {
    const pathname = usePathname();

    useEffect(() => {
        if (pathname) {
            trackFeatureAccess(pathname);
        }
    }, [pathname]);

    return null; // This component doesn't render anything
}
