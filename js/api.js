// js/api.js
import { supabase, currentUserId } from './main.js';
import { buildQrPayload, generateQrCodeDataURL } from './qr.js';

// Helper function to create a unique ID for the QR payload
const generateUniqueOrderId = () => `order_${Date.now()}_${Math.random().toString(16).slice(2, 8)}`;


/**
 * Places an order and handles the payment mode logic.
 * @param {object} details - Order details (productId, quantity, totalAmount, sellerId, paymentMethod)
 * @returns {object} - Order record and, for online, the QR Data URL.
 */
export const placeOrder = async (details) => {
    if (!currentUserId) throw new Error("User must be logged in to place an order.");
    
    const { productId, quantity, totalAmount, sellerId, sellerEmail, paymentMethod } = details;
    const orderId = generateUniqueOrderId();
    
    // 1. Determine Status
    const status = paymentMethod === 'online' ? 'complete' : 'pending';
    let qrDataURL = null;

    // 2. Online Payment Specifics
    if (paymentMethod === 'online') {
        const payload = buildQrPayload(sellerEmail, orderId, totalAmount);
        qrDataURL = generateQrCodeDataURL(payload);
    }
    
    // 3. Create Order Record
    const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert({
            id: orderId,
            buyer_id: currentUserId,
            seller_id: sellerId,
            product_id: productId,
            quantity: quantity,
            total_amount: totalAmount, // Stored in cents
            payment_method: paymentMethod,
            status: status
        })
        .select()
        .single();

    if (orderError) throw orderError;
    
    // 4. Update Product Inventory/Sold Count
    const { error: productError } = await supabase
        .from('products')
        .update({
            quantity: supabase.sql(`quantity - ${quantity}`), // Decrement
            sold_count: supabase.sql(`sold_count + ${quantity}`) // Increment
        })
        .eq('id', productId);
        
    if (productError) console.warn("Failed to update product inventory, check RLS.", productError);

    // 5. Emit Realtime Notification to Seller (Simulated)
    // You would use supabase.channel('notifications').send({...}) here.
    
    return { order, qrDataURL }; 
};