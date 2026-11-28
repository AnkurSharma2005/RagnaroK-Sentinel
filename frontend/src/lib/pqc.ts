import { ml_kem512 } from '@noble/post-quantum/ml-kem.js';

export async function generateKeypair() {
    const seed = crypto.getRandomValues(new Uint8Array(64));
    const keys = ml_kem512.keygen(seed);
    return keys;
}

export function decapsulate(ciphertext: Uint8Array, secretKey: Uint8Array) {
    return ml_kem512.decapsulate(ciphertext, secretKey);
}

// Helper to convert base64 to Uint8Array
export function base64ToUint8Array(base64: string): Uint8Array {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
}

export function uint8ArrayToBase64(bytes: Uint8Array): string {
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
}

// Derive AES-GCM key using WebCrypto HKDF
export async function deriveAESKey(sharedSecret: Uint8Array): Promise<CryptoKey> {
    const hkdfKey = await crypto.subtle.importKey(
        "raw",
        sharedSecret as unknown as ArrayBuffer,
        { name: "HKDF" },
        false,
        ["deriveKey"]
    );

    return crypto.subtle.deriveKey(
        {
            name: "HKDF",
            hash: "SHA-256",
            salt: new Uint8Array(),
            info: new TextEncoder().encode("pqc-aes-gcm-key")
        },
        hkdfKey,
        { name: "AES-GCM", length: 256 },
        true,
        ["encrypt", "decrypt"]
    );
}

export async function encryptPayload(payload: any, key: CryptoKey): Promise<{ iv: string, ciphertext: string }> {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const plaintext = new TextEncoder().encode(JSON.stringify(payload));
    
    const ciphertextBuffer = await crypto.subtle.encrypt(
        { name: "AES-GCM", iv: iv },
        key,
        plaintext
    );
    
    return {
        iv: uint8ArrayToBase64(iv),
        ciphertext: uint8ArrayToBase64(new Uint8Array(ciphertextBuffer))
    };
}

export async function decryptPayload(ivB64: string, ciphertextB64: string, key: CryptoKey): Promise<any> {
    const iv = base64ToUint8Array(ivB64);
    const ciphertext = base64ToUint8Array(ciphertextB64);
    
    const plaintextBuffer = await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: iv as unknown as ArrayBuffer },
        key,
        ciphertext as unknown as ArrayBuffer
    );
    
    const plaintext = new TextDecoder().decode(plaintextBuffer);
    return JSON.parse(plaintext);
}
