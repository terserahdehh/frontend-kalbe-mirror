"use client"

export function WaveBanner() {
    return (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-0">
            <img
                src="/wave.svg"
                alt=""
                aria-hidden="true"
                className="hidden sm:block w-full h-full" 
            />
            
            <img
                src="/wave-short.svg"
                alt=""
                aria-hidden="true"
                className="block sm:hidden w-full h-full"
            />
        </div>
    )
}
