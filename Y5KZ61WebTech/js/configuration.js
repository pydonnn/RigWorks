const savedConfigurationKey = 'rigworks-saved-configuration';
const quoteConfigurationKey = 'rigworks-quote-configuration';

function emptyConfiguration(catalog) {
    return Object.fromEntries(catalog.categories.map(category => [category.id, '']));
}

function resolvePart(catalog, selectedParts, categoryId) {
    const productId = selectedParts[categoryId];

    if (categoryId === 'gpu' && productId === 'integrated') {
        const processor = findProduct(catalog, 'cpu', selectedParts.cpu);
        const graphics = processor?.specifications.integratedGraphics;
        return graphics && graphics !== 'Nincs' ? { name: graphics, price: 0 } : undefined;
    }

    if (categoryId === 'cooler' && productId === 'included') {
        const processor = findProduct(catalog, 'cpu', selectedParts.cpu);
        const cooler = processor?.specifications.includedCooler;
        return cooler && cooler !== 'Nincs' ? { name: cooler, price: 0 } : undefined;
    }

    return findProduct(catalog, categoryId, productId);
}

function evaluateConfiguration(catalog, selectedParts) {
    const parts = {};
    let totalPrice = 0;
    let selectedCount = 0;

    for (const category of catalog.categories) {
        const product = resolvePart(catalog, selectedParts, category.id);
        parts[category.id] = product;

        if (product) {
            totalPrice += product.price;
            selectedCount++;
        }
    }

    const cpu = parts.cpu?.specifications;
    const motherboard = parts.motherboard?.specifications;
    const ram = parts.ram?.specifications;
    const computerCase = parts.case?.specifications;

    const checks = [
        cpu && motherboard ? cpu.socket === motherboard.socket : null,
        ram && motherboard ? ram.memoryType === motherboard.memoryType : null,
        motherboard && computerCase ? computerCase.supportedFormFactors.includes(motherboard.formFactor) : null
    ];

    const canRequestQuote = selectedCount === catalog.categories.length && checks.every(check => check === true);

    return { parts, totalPrice, selectedCount, checks, canRequestQuote };
}

function readConfiguration(catalog, storedValue) {
    const data = JSON.parse(storedValue);

    if (!data || data.schemaVersion !== 1 || !data.selectedParts ||
        typeof data.selectedParts !== 'object' || Array.isArray(data.selectedParts)) {
        throw new Error('Érvénytelen mentés.');
    }

    const selectedParts = emptyConfiguration(catalog);

    for (const category of catalog.categories) {
        const productId = data.selectedParts[category.id];

        if (typeof productId !== 'string' || (productId !== '' &&
            !(category.id === 'gpu' && productId === 'integrated') &&
            !(category.id === 'cooler' && productId === 'included') &&
            !findProduct(catalog, category.id, productId))) {
            throw new Error('Ismeretlen alkatrész a mentésben.');
        }

        selectedParts[category.id] = productId;
    }

    for (const category of catalog.categories) {
        if (selectedParts[category.id] && !resolvePart(catalog, selectedParts, category.id)) {
            throw new Error('Nem használható alkatrészválasztás.');
        }
    }

    return selectedParts;
}

function serializeConfiguration(selectedParts) {
    return JSON.stringify({ schemaVersion: 1, selectedParts });
}

function configurationFromBuild(catalog, build) {
    const selectedParts = { ...build.selectedParts };

    if (selectedParts.gpu === null) {
        selectedParts.gpu = 'integrated';
    }

    if (selectedParts.cooler === null) {
        selectedParts.cooler = 'included';
    }

    return readConfiguration(catalog, serializeConfiguration(selectedParts));
}
