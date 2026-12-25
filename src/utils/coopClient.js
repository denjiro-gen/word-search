import { io } from 'socket.io-client';

const COOP_SESSION_KEY = 'wordhunt3d_coop_session_v1';

/**
 * Create a Socket.IO client connected to the same-origin proxy (Vite dev / prod server)
 * or an explicit VITE_COOP_SERVER_URL if configured.
 */
export function createCoopSocket() {
  const serverUrl = import.meta.env?.VITE_COOP_SERVER_URL || undefined;
  return io(serverUrl, {
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 800,
    reconnectionDelayMax: 4000,
    timeout: 10000,
    autoConnect: true,
  });
}

/**
 * Store coop session credentials in sessionStorage so two browser tabs
 * can independently join the same room as two different players.
 */
export function saveCoopSession({ roomCode, playerId, playerToken, playerName }) {
  try {
    window.sessionStorage.setItem(
      COOP_SESSION_KEY,
      JSON.stringify({ roomCode, playerId, playerToken, playerName, savedAt: Date.now() })
    );
  } catch {
    // Ignore storage restrictions
  }
}

export function loadCoopSession() {
  try {
    const raw = window.sessionStorage.getItem(COOP_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.roomCode || !parsed?.playerToken) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearCoopSession() {
  try {
    window.sessionStorage.removeItem(COOP_SESSION_KEY);
  } catch {
    // Ignore storage restrictions
  }
}

/**
 * Promisified Socket.IO emit with timeout safeguard.
 */
export function emitWithAck(socket, event, payload = {}, timeoutMs = 8000) {
  return new Promise((resolve) => {
    if (!socket || !socket.connected) {
      resolve({ ok: false, error: 'Not connected to the cooperative server.' });
      return;
    }
    let settled = false;
    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve({ ok: false, error: 'Server timed out. Please try again.' });
      }
    }, timeoutMs);

    socket.emit(event, payload, (res) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(res || { ok: false, error: 'Empty response from server.' });
    });
  });
}
