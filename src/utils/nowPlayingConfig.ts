// src/utils/nowPlayingConfig.ts
//
// Runtime configuration for the "Now Playing" service that the Stage Mode
// connects to (WebSocket + HTTP query). The actual port is persisted in the
// Electron main process via electron-store; this module caches the value in
// memory so it is available synchronously to URL builders while remaining
// read-only through IPC.

let cachedNowPlayingPort: number | null = null;

export const DEFAULT_NOW_PLAYING_PORT = 14224;

function isValidPort(value: unknown): value is number {
    return typeof value === 'number' && Number.isInteger(value) && value > 0 && value <= 65535;
}

/**
 * Loads the configured Now Playing port from the main process and caches it.
 * Falls back to DEFAULT_NOW_PLAYING_PORT when the IPC bridge is unavailable
 * (e.g. running in a plain web build without Electron).
 */
export async function loadNowPlayingPort(): Promise<number> {
    if (typeof window === 'undefined' || !window.electron?.getNowPlayingPort) {
        return cachedNowPlayingPort ?? DEFAULT_NOW_PLAYING_PORT;
    }

    try {
        const port = await window.electron.getNowPlayingPort();
        cachedNowPlayingPort = isValidPort(port) ? port : DEFAULT_NOW_PLAYING_PORT;
    } catch {
        cachedNowPlayingPort = cachedNowPlayingPort ?? DEFAULT_NOW_PLAYING_PORT;
    }

    return cachedNowPlayingPort;
}

/**
 * Updates the in-memory cache without going through IPC. Call this after the
 * renderer writes a new port via saveNowPlayingPort so the next URL build
 * reflects the new value without waiting for a full reload.
 */
export function setCachedNowPlayingPort(port: number): void {
    cachedNowPlayingPort = isValidPort(port) ? port : DEFAULT_NOW_PLAYING_PORT;
}

/**
 * Returns the cached port, or the default if nothing has been loaded yet.
 */
export function getCachedNowPlayingPort(): number {
    return cachedNowPlayingPort ?? DEFAULT_NOW_PLAYING_PORT;
}

export function buildNowPlayingWsUrl(port: number = getCachedNowPlayingPort()): string {
    return `ws://localhost:${port}/api/ws/lyric`;
}

export function buildNowPlayingProgressUrl(port: number = getCachedNowPlayingPort()): string {
    return `http://localhost:${port}/api/query/progress`;
}