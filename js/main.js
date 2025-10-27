// js/main.js

import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm';
import { handleAuthStateChange, renderView } from './auth.js'; // Will define these in auth.js

// --- CONFIGURATION ---
const SUPABASE_URL = 'https://wgccomzowovyodtpkdhd.supabase.co'; 
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndnY2NvbXpvd292eW9kdHBrZGhkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE1Nzg4NDUsImV4cCI6MjA3NzE1NDg0NX0.y32mooKhZRFTyzjFJr3SMLswQbS5OzceS1GPZ1XSoJY';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
export let currentUserId = null; // Global to store the logged-in user's ID

// --- EVENT LISTENERS ---

// 1. Initial Load & Hash Change Listener (Router)
const router = () => {
    const hash = window.location.hash.slice(1) || 'browse';
    renderView(hash); 
};
window.addEventListener('hashchange', router);
window.addEventListener('load', router);

// 2. Supabase Auth State Change
supabase.auth.onAuthStateChange((event, session) => {
    // Update global user ID
    currentUserId = session?.user?.id || null;
    
    // Auth.js function handles UI/redirection
    handleAuthStateChange(event, session); 
});

// Example for button listeners
document.getElementById('btn-logout')?.addEventListener('click', async () => {
    await supabase.auth.signOut();
    window.location.hash = '#browse';
});

// Initial check when the script loads
(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (session) {
        currentUserId = session.user.id;
    }
    router(); // Render the initial view
})();