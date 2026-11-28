$(function () {
    const buildStatus = $('#build-status');
    const buildList = $('#build-list');
    const comparisonBody = $('#build-comparison tbody');

    loadCatalog().then(function (catalog) {
        return loadBuilds().then(function (data) {
            if (!Array.isArray(data.builds) || data.builds.length === 0) {
                throw new Error('Érvénytelen konfigurációs lista.');
            }

            const builds = data.builds.map(function (build) {
                const selectedParts = configurationFromBuild(catalog, build);
                const result = evaluateConfiguration(catalog, selectedParts);

                if (!result.canRequestQuote) {
                    throw new Error('Hiányos vagy nem kompatibilis összeállítás: ' + build.id);
                }

                return { ...build, parts: result.parts, totalPrice: result.totalPrice };
            });

            buildList.empty();
            $('#build-comparison thead tr').empty().append($('<th>').attr('scope', 'col').text('Szempont'));
            comparisonBody.empty();

            for (const build of builds) {
                const card = $('<article>').addClass('panel build-card');

                card.append(
                    $('<img>').attr({
                        src: artworkSource(build.image),
                        'data-artwork': build.image,
                        alt: '',
                        width: 600,
                        height: 520
                    }),
                    $('<h2>').text(build.name),
                    $('<p>').text(build.description),
                    $('<p>').addClass('small-text').text('Becsült ár: ' + formatPrice(build.totalPrice)),
                    $('<a>').addClass('button secondary').attr('href', 'configurator.html?build=' + encodeURIComponent(build.id)).text('Testreszabás')
                );
                buildList.append(card);
                $('#build-comparison thead tr').append($('<th>').attr('scope', 'col').text(build.name));
            }

            refreshArtworkImages();

            catalog.categories.forEach(function (category) {
                const row = $('<tr>').append($('<th>').attr('scope', 'row').text(category.name));

                for (const build of builds) {
                    row.append($('<td>').text(build.parts[category.id].name));
                }

                comparisonBody.append(row);
            });

            const priceRow = $('<tr>').append($('<th>').attr('scope', 'row').text('Becsült végösszeg'));

            for (const build of builds) {
                priceRow.append($('<td>').text(formatPrice(build.totalPrice)));
            }

            comparisonBody.append(priceRow);
            const priceDate = new Date(catalog.priceCheckedAt).toLocaleDateString('hu-HU', { timeZone: 'UTC' });
            buildStatus.text('Tájékoztató árak (' + priceDate + '), szállítás és szolgáltatások nélkül. A teljes kompatibilitást külön ellenőrizd!');
        });
    }).catch(function () {
        buildStatus.text('Nem sikerült betölteni az összeállításokat. Próbáld újra a helyi webszerveren!');
    });
});