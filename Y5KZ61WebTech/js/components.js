$(function () {
    const productList = $('#product-list');
    const searchInput = $('#search');
    const sortSelect = $('#sort');
    const categoryLinks = $('.filter-links a');
    const catalogStatus = $('#catalog-status');
    let catalog;
    let selectedCategory = 'all';

    const specificationLabels = {
        socket: 'Foglalat',
        cores: 'Magok',
        threads: 'Szálak',
        boostGHz: 'Max. órajel (GHz)',
        integratedGraphics: 'Processzor grafikája',
        includedCooler: 'Mellékelt hűtő',
        heightMm: 'Magasság (mm)',
        lengthMm: 'Hossz (mm)',
        recommendedPsuW: 'Ajánlott tápegység (W)',
        vramGB: 'VRAM (GB)',
        memoryType: 'Memóriatípus',
        chipset: 'Chipset',
        formFactor: 'Formátum',
        model: 'Modellazonosító',
        capacityGB: 'Kapacitás (GB)',
        modules: 'Modulok száma',
        speedMTs: 'Sebesség (MT/s)',
        interface: 'Interfész',
        powerW: 'Teljesítmény (W)',
        efficiency: 'Hatékonyság',
        supportedFormFactors: 'Támogatott alaplapok',
        coolingType: 'Hűtés típusa',
        supportedSockets: 'Támogatott foglalatok',
        radiatorMm: 'Radiátor (mm)'
    };

    function createProductCard(product, category) {
        const card = $('<article>').addClass('panel product-card');
        const icon = $('<span>').addClass('product-icon').css('mask-image', 'url(assets/icons/' + category.id + '.svg)');
        const image = $('<div>').addClass('product-image').attr('aria-hidden', 'true').append(icon);
        const details = $('<div>').addClass('product-details').attr('id', 'details-' + product.id).hide();
        const detailsButton = $('<button>').addClass('button secondary').attr({
            type: 'button',
            'aria-expanded': 'false',
            'aria-controls': 'details-' + product.id
        }).text('Részletek');
        const specifications = $('<dl>').addClass('product-specifications');

        for (const [key, value] of Object.entries(product.specifications)) {
            $('<dt>').text(specificationLabels[key] || key).appendTo(specifications);
            $('<dd>').text(Array.isArray(value) ? value.join(', ') : (value ?? 'Nincs')).appendTo(specifications);
        }

        details.append(
            specifications,
            $('<a>').addClass('text-link').attr({
                href: product.source,
                target: '_blank',
                rel: 'noopener noreferrer'
            }).text('Gyártói adatlap ↗'),
            $('<a>').addClass('text-link').attr({
                href: product.priceSource,
                target: '_blank',
                rel: 'noopener noreferrer'
            }).text('Árforrás ↗')
        );

        detailsButton.on('click', function () {
            const isExpanded = detailsButton.attr('aria-expanded') === 'true';
            detailsButton.attr('aria-expanded', String(!isExpanded));
            detailsButton.text(isExpanded ? 'Részletek' : 'Bezárás');
            const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 180;
            details.stop(true, true).slideToggle(duration);
        });

        card.append(
            image,
            $('<p>').addClass('small-text').text(category.name),
            $('<h3>').text(product.name),
            $('<p>').addClass('product-price').text(formatPrice(product.price)),
            detailsButton,
            details
        );

        return card;
    }

    function renderProducts() {
        const searchTerm = searchInput.val().trim().toLocaleLowerCase('hu-HU');
        const matchingProducts = [];

        for (const category of catalog.categories) {
            if (selectedCategory !== 'all' && selectedCategory !== category.id) {
                continue;
            }

            for (const product of category.products) {
                const searchableText = (product.name + ' ' + product.manufacturer).toLocaleLowerCase('hu-HU');

                if (searchableText.includes(searchTerm)) {
                    matchingProducts.push({ product, category });
                }
            }
        }

        const sortDirection = sortSelect.val();

        matchingProducts.sort(function (first, second) {
            const priceDifference = first.product.price - second.product.price;
            return sortDirection === 'descending' ? -priceDifference : priceDifference;
        });

        productList.empty();
        catalogStatus.text(matchingProducts.length + ' találat · Tájékoztató árak.');

        if (matchingProducts.length === 0) {
            productList.append($('<p>').addClass('notice').text('Nincs találat. Próbálj másik keresést vagy kategóriát!'));
            return;
        }

        const cards = matchingProducts.map(item => createProductCard(item.product, item.category));
        productList.append(cards);
    }

    function selectCategory(categoryId) {
        selectedCategory = catalog.categories.some(category => category.id === categoryId) ? categoryId : 'all';
        categoryLinks.removeAttr('aria-current');
        categoryLinks.filter(function () {
            return ($(this).data('category') || 'all') === selectedCategory;
        }).attr('aria-current', 'true');
        renderProducts();
    }

    loadCatalog().then(function (loadedCatalog) {
        catalog = loadedCatalog;
        searchInput.prop('disabled', false);
        sortSelect.prop('disabled', false);
        selectCategory(new URLSearchParams(window.location.search).get('category'));
        searchInput.on('input', renderProducts);
        sortSelect.on('change', renderProducts);
    }).catch(function () {
        catalogStatus.text('Nem sikerült betölteni az alkatrészeket. Ellenőrizd a helyi szervert, majd próbáld újra!');
    });
});
