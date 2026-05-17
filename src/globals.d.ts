interface Window {
  desktopAudio?: {
    mute: () => Promise<{ ok: boolean; message: string }>;
    unmute: () => Promise<{ ok: boolean; message: string }>;
  };
}
