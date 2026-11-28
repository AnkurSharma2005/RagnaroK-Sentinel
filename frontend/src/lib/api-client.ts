import axios from 'axios';
import {
    generateKeypair,
    uint8ArrayToBase64,
    base64ToUint8Array,
    decapsulate,
    deriveAESKey,
    encryptPayload,
    decryptPayload
} from './pqc';

// Global state for session
let sessionDetails: { sessionId: string; aesKey: CryptoKey } | null = null;
let handshakePromise: Promise<void> | null = null;

const api = axios.create({
    baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000',
    headers: {
        'Content-Type': 'application/json',
    }
});

function sleep(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

async function performHandshake(): Promise<void> {
    console.log('Starting PQC Handshake (ML-KEM-512)...');
    const { publicKey, secretKey } = await generateKeypair();
    const pkBase64 = uint8ArrayToBase64(publicKey);

    const response = await axios.post(`${api.defaults.baseURL}/api/pqc/handshake`, {
        client_public_key: pkBase64
    });

    const { session_id, ciphertext } = response.data;
    const ctBytes = base64ToUint8Array(ciphertext);
    const sharedSecret = decapsulate(ctBytes, secretKey);
    const aesKey = await deriveAESKey(sharedSecret);

    sessionDetails = {
        sessionId: session_id,
        aesKey: aesKey
    };

    console.log('PQC Session established securely.');
}

// Perform PQC Handshake with retries while backend is starting
export async function initializePQC(maxRetries = 20, delayMs = 1500) {
    if (sessionDetails) return;
    if (handshakePromise) return handshakePromise;

    handshakePromise = (async () => {
        for (let attempt = 1; attempt <= maxRetries; attempt++) {
            try {
                await performHandshake();
                return;
            } catch (error) {
                console.warn(`PQC handshake attempt ${attempt}/${maxRetries} failed.`, error);
                handshakePromise = null;
                if (attempt === maxRetries) {
                    throw error;
                }
                await sleep(delayMs);
            }
        }
    })();

    return handshakePromise;
}

// Request Interceptor
api.interceptors.request.use(async (config) => {
    if (typeof window !== 'undefined') {
        try {
            const userStr = localStorage.getItem('user');
            if (userStr) {
                const userObj = JSON.parse(userStr);
                if (userObj.role) {
                    config.params = { ...config.params, user: userObj.role };
                }
            }
        } catch (e) {}

        const token = localStorage.getItem('token');
        if (token) {
            config.headers = config.headers || {};
            config.headers['Authorization'] = `Bearer ${token}`;
        }
    }

    // Multipart uploads must not use the default JSON Content-Type (breaks FastAPI file parsing).
    if (config.data instanceof FormData) {
        config.headers = config.headers || {};
        delete config.headers['Content-Type'];
        delete config.headers['content-type'];
    }

    // Skip PQC encryption for handshake and file uploads
    if (config.url?.includes('/pqc/handshake') || config.url?.includes('upload') || config.url?.includes('/pdf/parse') || config.data instanceof FormData) {
        return config;
    }

    // Store original data for retry encryption in case of 401
    if (config.data && typeof config.data === 'object' && !(config as any).originalData) {
        try {
            (config as any).originalData = JSON.parse(JSON.stringify(config.data));
        } catch (e) {
            (config as any).originalData = config.data;
        }
    }

    if (!sessionDetails) {
        await initializePQC();
    }

    if (sessionDetails) {
        config.headers['X-PQC-Session-ID'] = sessionDetails.sessionId;
        if (config.data && typeof config.data === 'object') {
            const encryptedBody = await encryptPayload(config.data, sessionDetails.aesKey);
            config.data = encryptedBody;
        }
    }

    return config;
});

// Response Interceptor
api.interceptors.response.use(
    async (response) => {
        // Only decrypt if it's JSON and has iv/ciphertext
        if (response.data && response.data.iv && response.data.ciphertext && sessionDetails) {
            try {
                const decryptedData = await decryptPayload(
                    response.data.iv,
                    response.data.ciphertext,
                    sessionDetails.aesKey
                );
                response.data = decryptedData;
            } catch (error) {
                console.error('Failed to decrypt API response:', error);
                throw error;
            }
        }
        return response;
    },
    async (error) => {
        if (error.response && error.response.data && error.response.data.iv && error.response.data.ciphertext && sessionDetails) {
            try {
                const decryptedData = await decryptPayload(
                    error.response.data.iv,
                    error.response.data.ciphertext,
                    sessionDetails.aesKey
                );
                error.response.data = decryptedData;
            } catch (decErr) {
                console.error("Failed to decrypt error response:", decErr);
            }
        }

        const originalRequest = error.config;
        // If 401 Session Expired, clear so it can be renegotiated and retried
        if (error.response && error.response.status === 401 && error.response.data?.detail?.includes("PQC Session") && originalRequest && !originalRequest._retry) {
            console.warn("PQC Session expired. Clearing session and retrying request...");
            sessionDetails = null;
            handshakePromise = null;
            originalRequest._retry = true;

            try {
                // Renegotiate PQC session
                await initializePQC();

                const currentSession: any = sessionDetails;
                if (currentSession) {
                    // Update headers with new session ID
                    originalRequest.headers = originalRequest.headers || {};
                    originalRequest.headers['X-PQC-Session-ID'] = currentSession.sessionId;

                    // Re-encrypt body if there was original data
                    if (originalRequest.originalData) {
                        const encryptedBody = await encryptPayload(originalRequest.originalData, currentSession.aesKey);
                        originalRequest.data = encryptedBody;
                    }

                    // Retry request with the updated config
                    return api(originalRequest);
                }
            } catch (retryError) {
                console.error("Failed to retry request after PQC renegotiation:", retryError);
                return Promise.reject(retryError);
            }
        }
        return Promise.reject(error);
    }
);

export default api;
