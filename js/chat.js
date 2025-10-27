// js/chat.js
import { supabase, currentUserId } from './main.js';
// Assume api.js has a function to fetch user profile details
import { getProfileByUserId } from './api.js'; 

const chatView = document.getElementById('view-chat');
let currentChatId = null;
let messageSubscription = null;

// --- INITIALIZATION & SETUP ---

/**
 * Initiates or loads a chat session between the current user and the target user.
 * @param {string} targetUserId - The ID of the seller/buyer to chat with.
 */
export const startChat = async (targetUserId) => {
    if (!currentUserId || currentUserId === targetUserId) {
        alert("Cannot start chat. Must be logged in and chat partner must be another user.");
        return;
    }

    // 1. Check for existing chat (Chats table has a UNIQUE constraint on user1_id, user2_id)
    // We check both permutations: (User A, User B) or (User B, User A)
    const [id1, id2] = [currentUserId, targetUserId].sort(); // Sort to ensure consistent lookup

    let { data: chat, error } = await supabase
        .from('chats')
        .select('id')
        .or(`and(user1_id.eq.${id1},user2_id.eq.${id2}),and(user1_id.eq.${id2},user2_id.eq.${id1})`)
        .single();

    // 2. Create chat if it doesn't exist
    if (error && error.code === 'PGRST116') { // No rows found
        const { data: newChat, error: createError } = await supabase
            .from('chats')
            .insert({ user1_id: id1, user2_id: id2 })
            .select('id')
            .single();

        if (createError) {
            console.error('Error creating chat:', createError);
            return;
        }
        chat = newChat;
    } else if (error) {
        console.error('Error fetching chat:', error);
        return;
    }

    currentChatId = chat.id;
    window.location.hash = `#chat/${currentChatId}`; // Navigate to the chat view
    
    // 3. Load chat UI and messages
    await loadChatInterface(targetUserId); 
    subscribeToMessages(currentChatId);
};


/**
 * Renders the full chat interface and loads historical messages.
 * @param {string} targetUserId - The ID of the chat partner.
 */
const loadChatInterface = async (targetUserId) => {
    // Show the chat view and hide others (part of the router logic, but we enforce it here)
    document.querySelectorAll('[id^="view-"]').forEach(v => v.style.display = 'none');
    chatView.style.display = 'block';

    const { data: targetProfile } = await getProfileByUserId(targetUserId); // Placeholder API call
    const partnerName = targetProfile?.display_name || 'Chat Partner';

    chatView.innerHTML = `
        <div class="chat-header">
            <h3>Chat with ${partnerName}</h3>
            <button class="button-secondary" onclick="window.location.hash='#dashboard'">Back</button>
        </div>
        <div id="messages-container" class="messages-container">
            <p>Loading messages...</p>
        </div>
        <form id="chat-form" class="chat-input-area">
            <input type="text" id="message-input" placeholder="Type a message..." required />
            <button type="submit" class="button-primary">Send</button>
        </form>
    `;

    // Attach sender event
    document.getElementById('chat-form').addEventListener('submit', (e) => handleSendMessage(e, targetUserId));

    // Load history
    const { data: messages, error } = await supabase
        .from('messages')
        .select(`*, sender:sender_id(display_name)`)
        .eq('chat_id', currentChatId)
        .order('created_at', { ascending: true });

    if (error) {
        console.error('Error fetching history:', error);
        return;
    }

    const container = document.getElementById('messages-container');
    container.innerHTML = '';
    messages.forEach(msg => renderMessage(msg, container));
    container.scrollTop = container.scrollHeight; // Scroll to bottom
};


// --- REALTIME SUBSCRIPTION ---

/**
 * Subscribes to the messages table for new inserts specific to this chat.
 * @param {string} chatId - The ID of the current chat.
 */
const subscribeToMessages = (chatId) => {
    // Unsubscribe from any previous chat subscription
    if (messageSubscription) {
        supabase.removeChannel(messageSubscription);
    }

    messageSubscription = supabase
        .channel(`chat:${chatId}`) // Use a unique channel name based on chat ID
        .on(
            'postgres_changes',
            { event: 'INSERT', schema: 'public', table: 'messages', filter: `chat_id=eq.${chatId}` },
            (payload) => {
                // Realtime notification for a new message
                const container = document.getElementById('messages-container');
                if (container) {
                    renderMessage(payload.new, container);
                    container.scrollTop = container.scrollHeight;
                }
            }
        )
        .subscribe();
};


// --- SENDING MESSAGES ---

/**
 * Handles the message form submission and inserts a new message.
 */
const handleSendMessage = async (e, targetUserId) => {
    e.preventDefault();
    const input = document.getElementById('message-input');
    const body = input.value.trim();

    if (!body || !currentChatId || !currentUserId) return;

    const { error } = await supabase
        .from('messages')
        .insert({
            chat_id: currentChatId,
            sender_id: currentUserId,
            receiver_id: targetUserId,
            body: body
        });
        
    if (error) {
        alert('Failed to send message: ' + error.message);
        console.error(error);
    } else {
        // Clear input after successful insert (realtime will render it)
        input.value = '';
    }
};


// --- UI RENDERING ---

/**
 * Renders a single message element into the container.
 */
const renderMessage = (message, container) => {
    const isSender = message.sender_id === currentUserId;
    const time = new Date(message.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const messageEl = document.createElement('div');
    messageEl.classList.add('message', isSender ? 'message-sent' : 'message-received');
    
    // Note: The message object from Realtime has the sender_id/receiver_id, 
    // but the one from history (select statement) might contain the full sender object.
    const senderName = message.sender?.display_name || (isSender ? 'You' : 'Them');
    
    messageEl.innerHTML = `
        <div class="message-body">${message.body}</div>
        <span class="message-meta">${senderName} - ${time}</span>
    `;
    
    container.appendChild(messageEl);
};


// --- Expose for Router ---
// You will need to wire startChat into your router (e.g., when the hash is #chat/...).
window.startChat = startChat; 

// Note: Ensure your components.css has styles for .messages-container, .message-sent, and .message-received.