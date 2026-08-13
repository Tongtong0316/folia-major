// src/components/modal/NowPlayingPortField.tsx
//
// Self-contained input for the user's Now Playing service port. Reads/writes
// through window.electron.saveNowPlayingPort / getNowPlayingPort and keeps an
// in-memory cache up to date via setCachedNowPlayingPort so the WebSocket
// reconnects on the next tick.
//
// Render this component anywhere it should be reachable — it does not depend
// on stage mode being enabled or on a particular source being selected.

import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { setCachedNowPlayingPort } from '../../utils/nowPlayingConfig';
import { DEFAULT_NOW_PLAYING_PORT } from '../../utils/nowPlayingConfig';

export interface NowPlayingPortFieldProps {
    /** Whether the host is running inside Electron (controls disabled state). */
    isElectron: boolean;
}

interface ElectronBridge {
    getNowPlayingPort: () => Promise<unknown>;
    saveNowPlayingPort: (port: number) => Promise<unknown>;
}

function getBridge(): ElectronBridge | null {
    if (typeof window === 'undefined') return null;
    const electron = (window as any).electron;
    if (!electron || typeof electron.getNowPlayingPort !== 'function') return null;
    return electron as ElectronBridge;
}

function isValidPort(value: unknown): value is number {
    return typeof value === 'number' && Number.isInteger(value) && value > 0 && value <= 65535;
}

export const NowPlayingPortField: React.FC<NowPlayingPortFieldProps> = ({ isElectron }) => {
    const { t } = useTranslation();
    const [port, setPort] = useState<number>(DEFAULT_NOW_PLAYING_PORT);
    const [input, setInput] = useState<string>(String(DEFAULT_NOW_PLAYING_PORT));
    const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

    useEffect(() => {
        const bridge = getBridge();
        if (!bridge) return;
        bridge.getNowPlayingPort().then((raw: unknown) => {
            const n = Number(raw);
            if (isValidPort(n)) {
                setPort(n);
                setInput(String(n));
            } else {
                setPort(DEFAULT_NOW_PLAYING_PORT);
                setInput(String(DEFAULT_NOW_PLAYING_PORT));
            }
        }).catch(() => {
            /* keep defaults */
        });
    }, []);

    const saveLabel = (() => {
        switch (status) {
            case 'saving': return t('options.saving') || 'Saving...';
            case 'saved':  return t('options.saved')  || 'Saved';
            case 'error':  return t('options.invalid') || 'Invalid';
            default:       return t('options.save')   || 'Save';
        }
    })();

    const disabled = !isElectron || status === 'saving';

    return (
        <div className="space-y-2">
            <label
                className="text-[10px] uppercase tracking-[0.16em] opacity-60 block"
                style={{ color: 'var(--text-secondary)' }}
            >
                {t('options.nowPlayingPort') || 'Now Playing Port'}
            </label>
            <div className="flex flex-wrap items-center gap-2">
                <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={65535}
                    step={1}
                    value={input}
                    onChange={(e) => setInput(e.currentTarget.value)}
                    disabled={disabled}
                    className="w-32 px-3 py-2 bg-white/10 hover:bg-white/15 focus:bg-white/20 rounded-lg text-sm outline-none border border-white/10 focus:border-white/30 transition-colors disabled:opacity-40"
                    style={{ color: 'var(--text-primary)' }}
                />
                <button
                    type="button"
                    disabled={disabled}
                    onClick={async () => {
                        const bridge = getBridge();
                        const n = Number(input);
                        if (!isValidPort(n)) {
                            setStatus('error');
                            setInput(String(port));
                            setTimeout(() => setStatus('idle'), 1500);
                            return;
                        }
                        if (!bridge) {
                            setStatus('error');
                            setTimeout(() => setStatus('idle'), 1500);
                            return;
                        }
                        setStatus('saving');
                        const ok = await bridge.saveNowPlayingPort(n);
                        if (ok) {
                            setPort(n);
                            setInput(String(n));
                            setCachedNowPlayingPort(n);
                            setStatus('saved');
                        } else {
                            setStatus('error');
                            setInput(String(port));
                        }
                        setTimeout(() => setStatus('idle'), 1500);
                    }}
                    className="px-3 py-2 bg-white/10 hover:bg-white/15 rounded-lg text-xs transition-colors disabled:opacity-40"
                    style={{ color: 'var(--text-primary)' }}
                >
                    {saveLabel}
                </button>
                <button
                    type="button"
                    disabled={!isElectron}
                    onClick={async () => {
                        const bridge = getBridge();
                        if (!bridge) return;
                        const raw = await bridge.getNowPlayingPort();
                        const n = Number(raw);
                        if (isValidPort(n)) {
                            setPort(n);
                            setInput(String(n));
                        }
                    }}
                    className="px-3 py-2 bg-white/10 hover:bg-white/15 rounded-lg text-xs transition-colors disabled:opacity-40"
                    style={{ color: 'var(--text-primary)' }}
                >
                    {t('options.reset') || 'Reset'}
                </button>
            </div>
            <div className="text-[11px] opacity-50 break-all" style={{ color: 'var(--text-secondary)' }}>
                {t('options.nowPlayingPortHint') ||
                    `Default ${DEFAULT_NOW_PLAYING_PORT}. Connects to ws://localhost:<port>/api/ws/lyric. Changes take effect within a few seconds (auto-reconnect).`}
            </div>
        </div>
    );
};

export default NowPlayingPortField;