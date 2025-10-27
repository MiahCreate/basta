// js/qr.js

/**
 * Builds the compact payment payload string.
 * Format: qr://<seller_email>?order=<order_id>&amt=<amount_in_cents>
 */
export const buildQrPayload = (sellerEmail, orderId, amount) => {
    // Use URL encoding for robust transmission
    const params = new URLSearchParams();
    params.set('order', orderId);
    params.set('amt', amount); 
    
    return `qr://${sellerEmail}?${params.toString()}`;
};

/**
 * Generates a Data URL (image) for the given payload using QRious (via CDN).
 * @param {string} payload - The compact QR payment string.
 * @returns {string} - The Data URL of the QR code image.
 */
export const generateQrCodeDataURL = (payload) => {
    // Ensure QRious is loaded (it's globally available via the CDN script in index.html)
    if (typeof QRious === 'undefined') {
        console.error("QRious library not loaded. Check index.html script tag.");
        return '';
    }

    const qr = new QRious({
        value: payload,
        size: 250, // Size in pixels
        level: 'H' // High error correction
    });

    // QRious returns a Data URL (e.g., 'data:image/png;base64,...')
    return qr.toDataURL();
};