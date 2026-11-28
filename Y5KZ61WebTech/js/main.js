function artworkSource(source) {
    return document.documentElement.dataset.accent === 'orange'
        ? source.replace('.svg', '-orange.svg')
        : source;
}

const artworkCache = new Map();

function recolorArtwork(svg, color) {
    const channels = color.slice(1).match(/../g);
    const lightColor = '#' + channels.map(channel => {
        const value = parseInt(channel, 16);
        return Math.round(value + (255 - value) * 0.6).toString(16).padStart(2, '0');
    }).join('');

    return svg.replace(/#38bdf8/gi, color)
        .replace(/#a3d8f4|#acd9ee/gi, lightColor);
}

function refreshArtworkImage(image) {
    const source = image.dataset.artwork;
    const color = document.documentElement.dataset.artworkColor;
    const isComputer = source.startsWith('assets/images/');

    if (!isComputer || !color) {
        image.setAttribute('src', artworkSource(source));
        return;
    }

    if (color === '#38bdf8' || color === '#f59e0b') {
        image.setAttribute('src', color === '#f59e0b' ? source.replace('.svg', '-orange.svg') : source);
        return;
    }

    if (!artworkCache.has(source)) {
        artworkCache.set(source, fetch(source).then(response => {
            if (!response.ok) {
                throw new Error('Az ábra nem tölthető be.');
            }
            return response.text();
        }));
    }

    return artworkCache.get(source).then(svg => {
        if (document.documentElement.dataset.artworkColor === color) {
            const coloredSvg = recolorArtwork(svg, color);
            image.setAttribute('src', 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(coloredSvg));
        }
    }).catch(() => {
        artworkCache.delete(source);
        if (document.documentElement.dataset.artworkColor === color) {
            image.setAttribute('src', artworkSource(source));
            const status = document.getElementById('artwork-status');
            if (status) {
                status.textContent = 'A világítás színét nem sikerült megváltoztatni.';
            }
        }
    });
}

function refreshArtworkImages() {
    document.querySelectorAll('[data-artwork]').forEach(refreshArtworkImage);
}

(() => {
    'use strict';

    const menuButton = document.querySelector('.menu-toggle');
    const navigation = document.getElementById('site-nav');

    function setMenu(isOpen) {
        navigation.classList.toggle('is-open', isOpen);
        menuButton.setAttribute('aria-expanded', String(isOpen));
    }

    if (menuButton && navigation) {
        menuButton.addEventListener('click', () =>
            setMenu(menuButton.getAttribute('aria-expanded') !== 'true')
        );

        document.addEventListener('keydown', event => {
            if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
                setMenu(false);
                menuButton.focus();
            }
        });

        window.matchMedia('(min-width: 1101px)').addEventListener('change', event => {
            if (event.matches) {
                setMenu(false);
            }
        });
    }

    const themeToggle = document.getElementById('theme-toggle');
    const accentOptions = document.querySelectorAll('.accent-option');
    const blue = '#38bdf8';
    const orange = '#f59e0b';
    const appearanceKey = 'rigworks-appearance';
    let theme = 'dark';
    let color = blue;
    let artworkColor = '';
    const artworkPicker = document.getElementById('artwork-color');
    const artworkReset = document.getElementById('artwork-reset');
    const artworkStatus = document.getElementById('artwork-status');

    function applyAppearance() {
        document.documentElement.dataset.theme = theme;
        document.documentElement.dataset.accent = color === orange ? 'orange' : 'blue';
        document.documentElement.dataset.artworkColor = artworkColor;

        if (artworkPicker) {
            artworkPicker.value = artworkColor || color;
            artworkStatus.textContent = '';
        }

        const themeLabel = theme === 'dark' ? 'Váltás világos témára' : 'Váltás sötét témára';
        themeToggle.setAttribute('aria-label', themeLabel);
        themeToggle.setAttribute('title', themeLabel);

        accentOptions.forEach(option => {
            option.setAttribute('aria-pressed', String(option.dataset.color === color));
        });

        refreshArtworkImages();

        const favicon = document.querySelector('link[rel="icon"]');

        if (favicon) {
            favicon.setAttribute('href', artworkSource('assets/icons/rigworks.svg'));
        }
    }

    function saveAppearance() {
        try {
            localStorage.setItem(appearanceKey, JSON.stringify({ theme, color, artworkColor }));
        } catch (error) {
            return;
        }
    }

    if (themeToggle) {
        try {
            const savedAppearance = JSON.parse(localStorage.getItem(appearanceKey));

            if (savedAppearance) {
                theme = savedAppearance.theme === 'light' ? 'light' : 'dark';
                color = savedAppearance.color === orange ? orange : blue;
                artworkColor = typeof savedAppearance.artworkColor === 'string' && /^#[0-9a-f]{6}$/i.test(savedAppearance.artworkColor)
                    ? savedAppearance.artworkColor.toLowerCase() : '';
            }
        } catch (error) {
            theme = 'dark';
            color = blue;
            artworkColor = '';
        }

        applyAppearance();

        themeToggle.addEventListener('click', () => {
            theme = theme === 'dark' ? 'light' : 'dark';
            applyAppearance();
            saveAppearance();
        });

        if (artworkPicker) {
            artworkPicker.addEventListener('input', () => {
                if (!/^#[0-9a-f]{6}$/i.test(artworkPicker.value)) {
                    return;
                }

                artworkColor = artworkPicker.value.toLowerCase();
                applyAppearance();
                saveAppearance();
            });

            artworkReset.addEventListener('click', () => {
                artworkColor = '';
                applyAppearance();
                saveAppearance();
            });
        }

        accentOptions.forEach(option => {
            option.addEventListener('click', () => {
                color = option.dataset.color;
                applyAppearance();
                saveAppearance();
            });
        });
    }
})();
