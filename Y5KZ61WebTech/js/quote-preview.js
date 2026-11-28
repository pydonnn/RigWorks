$(function () {
    const summary = $('#quote-summary');
    const submitButton = $('#submit-quote');
    const requestedConfiguration = new URLSearchParams(window.location.search).get('configuration');

    if (requestedConfiguration !== '1') {
        submitButton.prop('disabled', false);
        return;
    }

    summary.text('Összeállítás betöltése...');

    loadCatalog().then(function (catalog) {
        const selectedParts = readConfiguration(catalog, sessionStorage.getItem(quoteConfigurationKey));
        const result = evaluateConfiguration(catalog, selectedParts);

        if (!result.canRequestQuote) {
            throw new Error('Hiányos vagy nem kompatibilis összeállítás.');
        }

        const list = $('<dl>').addClass('quote-parts');

        for (const category of catalog.categories) {
            $('<dt>').text(category.name).appendTo(list);
            $('<dd>').text(result.parts[category.id].name).appendTo(list);
        }

        summary.empty().append(list, $('<p>').addClass('small-text').text('Becsült végösszeg'),
            $('<p>').addClass('total').text(formatPrice(result.totalPrice)));
        submitButton.prop('disabled', false);
    }).catch(function () {
        summary.text('Nem sikerült betölteni az összeállításodat. Térj vissza a konfigurátorhoz!');
    });
});
