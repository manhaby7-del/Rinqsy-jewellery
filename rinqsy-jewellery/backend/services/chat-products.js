const { ensureCatalogSeeded, readCatalog, toStorefrontProduct } = require('./catalog');
const Product = require('../models/Product');
const mongoose = require('mongoose');

const CATEGORY_ALIASES = {
    earrings: ['earring', 'earrings', 'kaan', 'kanna', 'bali', 'tops', 'jhumka'],
    necklaces: ['necklace', 'necklaces', 'neck piece', 'haar', 'mala', 'pendant', 'chain'],
    bracelets: ['bracelet', 'bracelets', 'kangan', 'bangle', 'cuff'],
    rings: ['ring', 'rings', 'finger ring', 'band'],
    watches: ['watch', 'watches', 'watchers', 'ghari', 'smart watch', 'timepiece']
};

function normalize(text) {
    return String(text || '')
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

function getCategory(text) {
    const normalized = normalize(text);
    for (const [category, aliases] of Object.entries(CATEGORY_ALIASES)) {
        if (aliases.some(alias => normalized.includes(normalize(alias)))) return category;
    }
    return null;
}

function getMaxPrice(text) {
    const match = normalize(text).match(/(?:under|below|less than|maximum|max|kam|se kam|upto|up to)\s*(?:pkr|rs)?\s*(\d[\d,]*)/);
    if (!match) {
        const range = normalize(text).match(/(?:pkr|rs)\s*(\d[\d,]*)/);
        if (range && /under|below|less|kam|maximum|max/.test(normalize(text))) return Number(range[1].replace(/,/g, ''));
        return null;
    }
    return Number(match[1].replace(/,/g, ''));
}

function formatPrice(value) {
    return `Rs. ${Number(value).toLocaleString('en-PK')}`;
}

async function getLiveCatalog() {
    if (mongoose.connection.readyState !== 1) {
        throw new Error('MongoDB is unavailable');
    }
    await ensureCatalogSeeded();
    const products = await Product.find().sort({ sortOrder: 1 }).lean();
    return products.map(toStorefrontProduct);
}

function getStaticCatalog() {
    return readCatalog().map(product => ({
        id: product.id,
        name: product.name,
        category: product.category,
        price: product.price,
        oldPrice: product.oldPrice ?? null,
        tag: product.tag || '',
        discountPercent: product.discountPercent || 0,
        saleFeatured: Boolean(product.saleFeatured),
        image: product.image,
        description: product.description || '',
        stock: product.stock
    }));
}

async function searchProducts(message, options = {}) {
    let catalog;
    try {
        catalog = await getLiveCatalog();
    } catch (error) {
        catalog = getStaticCatalog();
    }

    const normalized = normalize(message);
    let matches = catalog;
    const category = getCategory(normalized);
    if (category) matches = matches.filter(product => product.category === category);

    const maxPrice = getMaxPrice(normalized);
    if (maxPrice) matches = matches.filter(product => product.price <= maxPrice);

    if (/bestseller|best seller|popular|top selling/.test(normalized)) {
        matches = matches.filter(product =>
            /bestseller|popular/.test(normalize(`${product.tag} ${product.description}`))
        );
    }
    if (/new arrival|newly added|naya|latest/.test(normalized)) {
        matches = matches.filter(product => normalize(product.tag) === 'new');
    }
    if (/sale|discount|offer|sasta|deal/.test(normalized)) {
        matches = matches.filter(product => product.oldPrice && product.oldPrice > product.price);
    }

    if (options.excludeIds) {
        matches = matches.filter(product => !options.excludeIds.includes(product.id));
    }

    matches = matches.filter(product => product.stock > 0);
    return {
        category,
        maxPrice,
        products: matches.slice(0, 6)
    };
}

function classifyIntent(message) {
    const text = normalize(message);
    if (/payment|pay|cash|card|bank|jazza|easypaisa|cod/.test(text)) return 'payment';
    if (/delivery|shipping|deliver|courier|paisa|shipping charge/.test(text)) return 'delivery';
    if (/track|tracking|dispatch|shipped|order status/.test(text)) return 'tracking';
    if (/damaged|damage|missing|return|exchange|refund|broken/.test(text)) return 'returns';
    if (/contact|support|email|phone|call|helpline/.test(text)) return 'support';
    if (/place.*order|checkout|how.*buy|how.*order|cod|bag/.test(text)) return 'order';
    if (/explore|show|find|looking|buy|recommend|suggest|gift|under|below|new arrival|bestseller|sale|collection|earring|necklace|bracelet|ring|watch|jewellery/.test(text)) return 'products';
    return 'general';
}

function productReply(result) {
    const { category, maxPrice, products } = result;
    if (!products.length) {
        const categoryName = category ? category : 'matching';
        const priceText = maxPrice ? ` under ${formatPrice(maxPrice)}` : '';
        return `I couldn’t find available ${categoryName} products${priceText} in the current catalogue. I can show another category or help you contact Rinqsy support.`;
    }
    const categoryName = category ? `${category[0].toUpperCase()}${category.slice(1)}` : 'Jewellery';
    const priceText = maxPrice ? ` under ${formatPrice(maxPrice)}` : '';
    return `Here are ${categoryName.toLowerCase()} options${priceText}. Prices and availability are from the current Rinqsy catalogue.`;
}

module.exports = {
    classifyIntent,
    formatPrice,
    getCategory,
    getMaxPrice,
    getLiveCatalog,
    productReply,
    searchProducts
};
