// js/ui.js

const modalContainer = document.getElementById('modal-container');
const productFeedContainer = document.getElementById('view-browse');

// --- PRODUCT RENDERING ---

/**
 * Creates the HTML element for a single product card in the browse feed.
 * @param {object} product - Product data object, potentially including seller profile.
 * @returns {HTMLElement} - The fully constructed product card element.
 */
export const renderProductCard = (product) => {
    const card = document.createElement('article');
    card.className = 'product-card';
    card.dataset.productId = product.id;

    const priceUSD = (product.price / 100).toFixed(2);
    const firstImage = product.images?.[0] || 'path/to/default/placeholder.jpg';
    const sellerName = product.profiles?.display_name || 'N/A'; // Assuming a join was done in api.js

    card.innerHTML = `
        <div class="product-card-image" style="background-image: url('${firstImage}');">
            <button class="favorite-btn" data-product-id="${product.id}">
                ❤️
            </button>
        </div>
        <div class="product-card-details">
            <h4 class="product-title">${product.title}</h4>
            <p class="product-seller">Seller: ${sellerName}</p>
            <p class="product-price">$${priceUSD}</p>
            <button class="button-primary view-details-btn" data-product-id="${product.id}">View Details</button>
        </div>
    `;

    // Add event listener to view details
    card.querySelector('.view-details-btn').addEventListener('click', () => {
        window.location.hash = `#product/${product.id}`;
    });
    
    // Add event listener for favoriting (logic defined in another module, e.g., favorites.js)
    card.querySelector('.favorite-btn').addEventListener('click', (e) => {
        e.stopPropagation(); // Prevent the card click/navigation
        // Call a global function: toggleFavorite(product.id);
        console.log(`Toggling favorite for ${product.id}`);
    });

    return card;
};

/**
 * Populates the main browse feed with product cards.
 * @param {Array<object>} products - Array of product data.
 * @param {boolean} append - If true, appends new products (for infinite scroll).
 */
export const renderProductFeed = (products, append = false) => {
    const fragment = document.createDocumentFragment();
    products.forEach(product => {
        fragment.appendChild(renderProductCard(product));
    });

    if (!append) {
        productFeedContainer.innerHTML = '';
    }
    productFeedContainer.appendChild(fragment);

    // Initial setup for the browse container styling (using grid)
    if (!productFeedContainer.classList.contains('product-grid')) {
        productFeedContainer.classList.add('product-grid');
    }
};

// --- PRODUCT DETAIL RENDERING (Simplified Example) ---

/**
 * Renders the detailed view of a single product.
 * @param {object} product - Full product detail object.
 */
export const renderProductDetail = (product) => {
    const detailContainer = document.getElementById('view-product-detail');
    if (!detailContainer) return;
    
    const priceUSD = (product.price / 100).toFixed(2);
    
    // Simple rendering of the product details
    detailContainer.innerHTML = `
        <button onclick="window.location.hash='#browse'" class="button-secondary">← Back to Browse</button>
        <div class="product-detail-layout">
            <div class="image-gallery">
                <img src="${product.images?.[0] || 'path/to/default/placeholder.jpg'}" alt="${product.title}">
                </div>
            <div class="product-info">
                <h1>${product.title}</h1>
                <p class="price">$${priceUSD}</p>
                <p class="description">${product.description}</p>
                <p class="stock">${product.quantity > 0 ? `In Stock: ${product.quantity}` : 'Out of Stock'}</p>
                
                <div class="actions">
                    <button id="btn-checkout" class="button-primary">Place Order</button>
                    <button id="btn-chat" class="button-secondary">Chat with Seller</button>
                </div>

                <div id="reviews-section">
                    </div>
            </div>
        </div>
    `;
    
    // Add event listener for chat (assuming startChat is available globally or imported)
    document.getElementById('btn-chat').addEventListener('click', () => {
        // Assume seller_id is on the product object
        window.startChat(product.seller_id); 
    });

    // Add event listener for checkout
    document.getElementById('btn-checkout').addEventListener('click', () => {
        // Navigate to a checkout view, passing product ID
        window.location.hash = `#checkout/${product.id}`;
    });

    detailContainer.style.display = 'block';
};


// --- UTILITY FUNCTIONS: MODALS & LOADING ---

/**
 * Displays a modal with custom content.
 * @param {string} contentHTML - The HTML content to place inside the modal body.
 */
export const showModal = (contentHTML) => {
    if (!modalContainer) return;
    
    // Create the modal structure
    modalContainer.innerHTML = `
        <div class="modal-overlay" id="modal-overlay">
            <div class="modal-content">
                ${contentHTML}
                <button class="close-modal-btn" onclick="ui.hideModal()">X</button>
            </div>
        </div>
    `;
    modalContainer.style.display = 'block';
    
    // Close modal on overlay click
    document.getElementById('modal-overlay').addEventListener('click', (e) => {
        if (e.target.id === 'modal-overlay') {
            hideModal();
        }
    });
};

/**
 * Hides the currently displayed modal.
 */
export const hideModal = () => {
    if (modalContainer) {
        modalContainer.innerHTML = '';
        modalContainer.style.display = 'none';
    }
};

/**
 * Toggles a global loading indicator (e.g., for async API calls).
 * @param {boolean} show - True to show the loader, false to hide.
 */
export const toggleLoadingState = (show) => {
    const body = document.body;
    if (show) {
        body.classList.add('loading');
        // Optionally, show a spinner in a fixed overlay
    } else {
        body.classList.remove('loading');
    }
};


// Expose functions globally for use in inline HTML or external scripts if necessary
window.ui = { showModal, hideModal };