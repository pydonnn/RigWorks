const video = document.getElementById('guide-video');
const playButton = document.getElementById('video-play');
const pauseButton = document.getElementById('video-pause');
const restartButton = document.getElementById('video-restart');
const muteButton = document.getElementById('video-mute');
const videoStatus = document.getElementById('video-status');

function playVideo() {
    video.play().then(function () {
        videoStatus.textContent = '';
    }).catch(function () {
        videoStatus.textContent = 'A videót nem sikerült lejátszani.';
    });
}

playButton.addEventListener('click', playVideo);

pauseButton.addEventListener('click', function () {
    video.pause();
});

restartButton.addEventListener('click', function () {
    if (video.readyState > 0) {
        video.currentTime = 0;
    }

    playVideo();
});

muteButton.addEventListener('click', function () {
    video.muted = !video.muted;
});

video.addEventListener('volumechange', function () {
    muteButton.textContent = video.muted ? 'Hang bekapcsolása' : 'Némítás';
    muteButton.setAttribute('aria-pressed', String(video.muted));
});

video.addEventListener('error', function () {
    videoStatus.textContent = 'A videófájl nem érhető el.';
}, true);
