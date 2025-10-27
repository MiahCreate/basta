// js/auth.js
import { supabase, currentUserId } from './main.js';
import { getCurrentUserEmail } from './api.js'; // Assume you'll add an API function to get profile data

// Elements must be declared with 'let' and initialized to null
// so they can be set later after the DOM is ready.
let authView = null;
let browseView = null;
let dashboardView = null;
let btnLogin = null;
let btnDashboard = null;
let btnLogout = null;

// --- INITIALIZATION ---
/**
 * Retrieves all necessary DOM elements and attaches initial event listeners.
 * This function is called only after the DOM is fully loaded.
 */
const initializeDom = () => {
    // 1. Retrieve Elements
    authView = document.getElementById('view-auth');
    browseView = document.getElementById('view-browse');
    dashboardView = document.getElementById('view-dashboard');
    btnLogin = document.getElementById('btn-login');
    btnDashboard = document.getElementById('btn-dashboard');
    btnLogout = document.getElementById('btn-logout');

    // 2. Attach Listeners now that elements are guaranteed to exist
    attachNavButtonListeners();
};

// --- VIEW RENDERING & ROUTER LOGIC ---

/**
 * Hides all main content views and shows the one specified.
 * This acts as a basic Single Page Application (SPA) router.
 * @param {string} viewName - The hash fragment (e.g., 'browse', 'dashboard', 'login').
 */
export const renderView = (viewName) => {
    // Hide all views, using a null check for robustness
    [browseView, dashboardView, authView].forEach(v => v ? v.style.display = 'none' : null);

    // Get the current session user
    const loggedIn = !!currentUserId;

    // Determine which view to show
    let viewToShow;
    let title = 'Marketplace';

    // Protect Dashboard view
    if (viewName === 'dashboard' && loggedIn) {
        viewToShow = dashboardView;
        title = 'User Dashboard';
        console.log("Rendering Dashboard...");
    } else if (viewName === 'login' || viewName === 'register') {
        if (loggedIn) {
            // If already logged in, redirect to browse
            window.location.hash = 'browse';
            return;
        }
        viewToShow = authView;
        title = viewName === 'login' ? 'Login' : 'Register';
        // Render and attach listeners for the auth form (with null check)
        if (authView) {
            authView.innerHTML = renderAuthView(viewName);
            attachAuthFormListeners(viewName);
        }
    } else if (viewName === 'browse') {
        viewToShow = browseView;
        title = 'Browse Products';
        // In a real app, this is where you'd call loadProducts()
        console.log("Rendering Browse Products...");
    } else {
        // Fallback
        viewToShow = browseView;
        title = 'Browse Products';
    }

    if (viewToShow) {
        viewToShow.style.display = 'block';
    }
    
    // Safely update the view title
    const titleEl = document.getElementById('current-view-title');
    if (titleEl) {
        titleEl.textContent = title;
    }
};

// --- AUTH STATE & UI MANAGEMENT ---

/**
 * Updates the UI based on the user's authentication state.
 * @param {object} user - The Supabase user object or null.
 */
export const handleAuthStateChange = (user) => {
    // Update global currentUserId is done in main.js, this handles UI updates.
    const loggedIn = !!user;

    // 1. Update Navigation Buttons visibility (only if elements are initialized)
    if (btnLogin && btnDashboard && btnLogout) { 
        if (loggedIn) {
            // Ensure profile exists if user is new
            checkAndCreateProfile(user); 
            btnLogin.style.display = 'none';
            btnDashboard.style.display = 'block';
            btnLogout.style.display = 'block';
        } else {
            btnLogin.style.display = 'block';
            btnDashboard.style.display = 'none';
            btnLogout.style.display = 'none';
        }
    }
    
    // 2. Re-render current view to reflect auth status (e.g., redirect from 'dashboard')
    renderView(window.location.hash.slice(1) || 'browse');
};


/**
 * Handles the login form submission.
 */
const handleLogin = async (e) => {
    e.preventDefault();
    const email = document.getElementById('auth-email').value;
    const password = document.getElementById('auth-password').value;
    const messageEl = document.getElementById('auth-message');
    messageEl.textContent = 'Logging in...';

    const { error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
        messageEl.textContent = `Error: ${error.message}`;
    }
    // Success is handled by the global handleAuthStateChange listener
};

/**
 * Handles the logout action.
 */
const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
        console.error('Logout error:', error);
    }
    // Success is handled by handleAuthStateChange
};


// --- INITIAL EVENT LISTENERS ---

/**
 * Attaches event listeners to the main navigation auth buttons.
 */
const attachNavButtonListeners = () => {
    // Login button: Navigates to the login/auth view
    // Elements are guaranteed to exist here due to initializeDom
    btnLogin.addEventListener('click', () => {
        window.location.hash = 'login'; // Navigate to the auth view
    });

    // Dashboard button: Navigates to the dashboard view
    btnDashboard.addEventListener('click', () => {
        window.location.hash = 'dashboard'; // Navigate to the dashboard
    });

    // Logout button: Calls logout
    btnLogout.addEventListener('click', handleLogout); 
};

// --- AUTH VIEW RENDERING & FORM LISTENERS ---

/**
 * Renders the HTML for the login or register form.
 */
const renderAuthView = (mode) => {
    const isLogin = mode === 'login';
    const formTitle = isLogin ? 'Login to your account' : 'Create a new account';
    const submitText = isLogin ? 'Login' : 'Register';
    const switchLink = isLogin 
        ? `<p class="form-switch">Don't have an account? <a href="#register">Register</a></p>`
        : `<p class="form-switch">Already have an account? <a href="#login">Login</a></p>`;

    return `
        <div class="auth-form-container">
            <h3>${formTitle}</h3>
            <form id="auth-form">
                <div class="form-group">
                    <label for="auth-email">Email</label>
                    <input type="email" id="auth-email" required>
                </div>
                <div class="form-group">
                    <label for="auth-password">Password</label>
                    <input type="password" id="auth-password" required>
                </div>
                <button type="submit" class="button-primary">${submitText}</button>
            </form>
            <p id="auth-message" class="message-area"></p>
            ${switchLink}
        </div>
    `;
};

/**
 * Attaches submit listeners to the dynamically rendered auth form.
 */
const attachAuthFormListeners = (mode) => {
    const form = document.getElementById('auth-form');
    if (form) {
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            if (mode === 'login') {
                handleLogin(e);
            } else {
                // Simplified registration logic placeholder - using handleLogin for testing purposes
                handleLogin(e); 
            }
        });
    }
    // Update the hash on link clicks inside the rendered form
    document.querySelectorAll('.form-switch a').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            window.location.hash = link.getAttribute('href').slice(1);
        });
    });
};

// --- PROFILE EXTENSION LOGIC ---

/**
 * Checks if a profile exists for the new user and creates one if necessary.
 * This ensures every auth.user has an entry in the 'profiles' table.
 */
const checkAndCreateProfile = async (user) => {
    const { data, error } = await supabase
        .from('profiles')
        .select('id')
        .eq('id', user.id)
        .maybeSingle();

    if (error) {
        console.error('Error checking profile:', error);
        return;
    }

    // If no profile found, create one
    if (!data) {
        console.log(`Creating profile for new user: ${user.email}`);
        const { error: insertError } = await supabase
            .from('profiles')
            .insert({ 
                id: user.id, 
                email: user.email, 
                display_name: user.email.split('@')[0], // Default display name
                is_seller: false 
            });

        if (insertError) {
            console.error('Error creating profile:', insertError);
        }
    }
};

// Run the initialization when the DOM is fully loaded
window.addEventListener('DOMContentLoaded', initializeDom);
