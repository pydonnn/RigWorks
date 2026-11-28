function loadCatalog() {
    return $.ajax({
        url: 'data/components.json',
        dataType: 'json'
    }).then(function (catalog) {
        if (!catalog || !Array.isArray(catalog.categories)) {
            throw new Error('Érvénytelen katalógus.');
        }

        const productIds = new Set();
        const categoryIds = new Set();

        for (const category of catalog.categories) {
            if (!category.id || categoryIds.has(category.id) || !Array.isArray(category.products)) {
                throw new Error('Érvénytelen kategória.');
            }

            categoryIds.add(category.id);

            for (const product of category.products) {
                if (!product.id || productIds.has(product.id) || !product.name ||
                    !Number.isInteger(product.price) || product.price < 0 || !product.specifications) {
                    throw new Error('Érvénytelen alkatrész.');
                }

                productIds.add(product.id);
            }
        }

        return catalog;
    });
}

function findProduct(catalog, categoryId, productId) {
    const category = catalog.categories.find(category => category.id === categoryId);
    return category?.products.find(product => product.id === productId);
}

function formatPrice(price) {
    return price.toLocaleString('hu-HU') + ' Ft';
}

function loadBuilds() {
    return $.ajax({
        url: 'data/builds.json',
        dataType: 'json'
    });
}
