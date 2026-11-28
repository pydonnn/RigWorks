$(function () {
    const status = $('#configuration-status');
    const saveButton = $('#save-configuration');
    const loadButton = $('#load-configuration');
    const resetButton = $('#reset-configuration');
    const quoteButton = $('#request-quote');
    const buildSelect = $('#preset-build');
    let catalog;
    let selectedParts;
    let builds = [];

    function updateSpecialOptions() {
        for (const [categoryId, specialId] of [['gpu', 'integrated'], ['cooler', 'included']]) {
            const select = $('#part-' + categoryId);
            select.find('option[value="' + specialId + '"]').remove();

            const specialPart = resolvePart(catalog, { ...selectedParts, [categoryId]: specialId }, categoryId);

            if (specialPart) {
                const label = categoryId === 'gpu' ? ' (processzor grafikája)' : ' (mellékelt hűtő)';
                select.append($('<option>').val(specialId).text(specialPart.name + label));
            } else if (selectedParts[categoryId] === specialId) {
                selectedParts[categoryId] = '';
            }
        }
    }

    function renderConfiguration() {
        updateSpecialOptions();
        const result = evaluateConfiguration(catalog, selectedParts);

        for (const category of catalog.categories) {
            const select = $('#part-' + category.id);
            const product = result.parts[category.id];
            select.val(selectedParts[category.id]);
            select.closest('.part-row').find('.part-price').text(product ? formatPrice(product.price) : '— Ft');
        }

        $('#selection-count').text(result.selectedCount + ' / ' + catalog.categories.length + ' kiválasztva');
        $('.selection progress').val(result.selectedCount);
        $('#total-price').text(formatPrice(result.totalPrice));

        $('.status-list li').each(function (index) {
            const check = result.checks[index];
            const row = $(this);
            const state = check === null ? 'unknown' : check ? 'pass' : 'fail';
            const message = check === null ? 'Nem ellenőrizhető' : check ? 'Kompatibilis' : 'Nem kompatibilis';
            row.find('.status-icon').attr('data-state', state);
            row.find('small').text(message);
        });

        quoteButton.prop('disabled', !result.canRequestQuote);
        $('#quote-hint').text(result.canRequestQuote ? 'Kész az összeállításod, kérhetsz ajánlatot!' :
            'Az ajánlatkéréshez válassz ki minden alkatrészt. Mindhárom ellenőrzésnek sikerülnie kell.');
    }

    function applyBuild(buildId) {
        const build = builds.find(build => build.id === buildId);

        if (!build) {
            status.text('Nem található ez az összeállítás.');
            return;
        }

        try {
            selectedParts = configurationFromBuild(catalog, build);
            buildSelect.val(buildId);
            renderConfiguration();
            status.text(build.name + ' betöltve. Szabd a saját igényeidre!');
        } catch (error) {
            status.text('Nem sikerült betölteni az összeállítást.');
        }
    }

    function initializeConfigurator() {
        selectedParts = emptyConfiguration(catalog);

        for (const category of catalog.categories) {
            const select = $('#part-' + category.id);
            select.empty().append($('<option>').val('').text('Válassz alkatrészt'));

            for (const product of category.products) {
                select.append($('<option>').val(product.id).text(product.name));
            }

            select.prop('disabled', false).on('change', function () {
                selectedParts[category.id] = this.value;
                buildSelect.val('');
                renderConfiguration();
                status.text('A változtatásokat még nem mentetted el.');
            });
        }

        saveButton.prop('disabled', false).on('click', function () {
            try {
                localStorage.setItem(savedConfigurationKey, serializeConfiguration(selectedParts));
                status.text('Az összeállításodat elmentettük.');
            } catch (error) {
                status.text('A mentés nem sikerült. A böngésző helyi tárolója nem elérhető.');
            }
        });

        loadButton.prop('disabled', false).on('click', function () {
            try {
                const savedValue = localStorage.getItem(savedConfigurationKey);

                if (savedValue === null) {
                    status.text('Még nincs mentett összeállításod.');
                    return;
                }

                selectedParts = readConfiguration(catalog, savedValue);
                buildSelect.val('');
                renderConfiguration();
                status.text('Betöltöttük a mentett összeállításodat.');
            } catch (error) {
                status.text('A mentés nem olvasható vagy már nem érvényes.');
            }
        });

        resetButton.prop('disabled', false).on('click', function () {
            selectedParts = emptyConfiguration(catalog);
            buildSelect.val('');
            renderConfiguration();
            status.text('Újrakezdheted az összeállítást. A korábbi mentésed megmaradt.');
        });

        quoteButton.on('click', function () {
            if (!evaluateConfiguration(catalog, selectedParts).canRequestQuote) {
                return;
            }

            try {
                sessionStorage.setItem(quoteConfigurationKey, serializeConfiguration(selectedParts));
                window.location.href = 'contact.html?configuration=1';
            } catch (error) {
                status.text('Nem sikerült átadni az összeállítást az ajánlatkéréshez.');
            }
        });

        renderConfiguration();
        status.text('Válassz alkatrészeket, vagy tölts be egy kész összeállítást!');
    }

    loadCatalog().then(function (loadedCatalog) {
        catalog = loadedCatalog;
        initializeConfigurator();

        return loadBuilds().then(function (data) {
            if (!Array.isArray(data.builds)) {
                throw new Error('Érvénytelen összeállítások.');
            }

            builds = data.builds;

            for (const build of builds) {
                buildSelect.append($('<option>').val(build.id).text(build.name));
            }

            buildSelect.prop('disabled', false).on('change', function () {
                if (this.value) {
                    applyBuild(this.value);
                }
            });

            const requestedBuild = new URLSearchParams(window.location.search).get('build');

            if (requestedBuild) {
                applyBuild(requestedBuild);
            }
        }).catch(function () {
            status.text('A kész összeállítások nem tölthetők be, de saját gépet továbbra is tervezhetsz.');
        });
    }).catch(function () {
        status.text('Nem sikerült betölteni az alkatrészeket. Ellenőrizd a helyi webszervert!');
    });
});
