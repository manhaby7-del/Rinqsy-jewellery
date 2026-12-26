const test = require('node:test');
const assert = require('node:assert/strict');
const {
    classifyIntent,
    getCategory,
    getMaxPrice,
    searchProducts
} = require('../backend/services/chat-products');

test('classifies store questions and normalizes synonyms', () => {
    assert.equal(getCategory('show golden earrings'), 'earrings');
    assert.equal(getCategory('kangan dikhao'), 'bracelets');
    assert.equal(getCategory('ghari under Rs. 5000'), 'watches');
    assert.equal(classifyIntent('What payment methods do you accept?'), 'payment');
    assert.equal(classifyIntent('How much is delivery?'), 'delivery');
    assert.equal(classifyIntent('Show me earrings under PKR 2000'), 'products');
});

test('extracts maximum prices from natural-language questions', () => {
    assert.equal(getMaxPrice('golden earrings under PKR 2000'), 2000);
    assert.equal(getMaxPrice('rings below Rs. 1800'), 1800);
    assert.equal(getMaxPrice('show me jewellery'), null);
});

test('retrieves real catalogue products with category and price filters', async () => {
    const result = await searchProducts('Show me golden earrings under PKR 2000');
    assert.equal(result.category, 'earrings');
    assert.equal(result.maxPrice, 2000);
    assert.ok(result.products.length > 0);
    assert.ok(result.products.every(product =>
        product.category === 'earrings' &&
        product.price <= 2000 &&
        product.stock > 0 &&
        Boolean(product.name) &&
        Boolean(product.image)
    ));
});
