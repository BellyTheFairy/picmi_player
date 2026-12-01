const tracks = [
    {
        title: "Housewife",
        artist: "Tate McRae",
        cover: "images/tate.jpg",
        src: "songs/housewife.mp3",
        lyrics: ""
    },
    {
        title: "TIT FOR TAT",
        artist: "Tate McRae",
        cover: "images/tit-for-tat.jpg",
        src: "songs/tit-for-tat.mp3",
        lyrics: ""
    },
    {
        title: "Sports car",
        artist: "Tate McRae",
        cover: "images/sports-car.jpg",
        src: "songs/sports-car.mp3",
        lyrics: ""
    },
    {
        title: "greedy",
        artist: "Tate McRae",
        cover: "images/tate.jpg",
        src: "songs/greedy.mp3",
        lyrics: ""
    }
];

function el(id) {
    return document.getElementById(id);
}

function on(id, fn) {
    const b = el(id);
    if (b) b.onclick = fn;
}

const audio = el("audio");
const image = el("song-image");
const nameEl = el("song-name");
const artistEl = el("artist-name");
const stopIcon = el("stop");
const progress = document.querySelector(".progress");
const fill = document.querySelector(".fill");
const currentEl = el("current");
const totalEl = el("total");
const lyricsBox = el("lyrics");
const lyricsTitle = el("lyrics-title");
const lyricsText = el("lyrics-text");
const playlistEl = el("playlist");

let current = 0;

async function loadLyrics(t) {
    if (t.lyrics) {
        lyricsText.textContent = t.lyrics;
        return;
    }
    lyricsText.textContent = "Загрузка...";
    let text = "";
    try {
        const q = encodeURIComponent(t.artist + " " + t.title);
        const res = await fetch("https://lrclib.net/api/search?q=" + q);
        const list = await res.json();
        if (Array.isArray(list) && list.length) {
            text = list[0].plainLyrics || "";
        }
    } catch (e) {}
    if (!text) {
        try {
            const res = await fetch("https://api.lyrics.ovh/v1/" +
                encodeURIComponent(t.artist) + "/" +
                encodeURIComponent(t.title));
            const data = await res.json();
            text = data.lyrics || "";
        } catch (e) {}
    }
    lyricsText.textContent = text || "Текст не найден";
}

function loadTrack(i) {
    current = (i + tracks.length) % tracks.length;
    const t = tracks[current];
    audio.src = t.src;
    image.src = t.cover;
    nameEl.textContent = t.title;
    artistEl.textContent = t.artist;
    lyricsTitle.textContent = t.title + " — " + t.artist;
    fill.style.width = "0";
    currentEl.textContent = "00:00";
    document.querySelectorAll(".item").forEach((item, n) => {
        item.classList.toggle("active", n === current);
    });
    loadLyrics(t);
}

function switchTrack(i) {
    loadTrack(i);
    audio.play();
}

function format(s) {
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return (m < 10 ? "0" + m : m) + ":" + (sec < 10 ? "0" + sec : sec);
}

function renderPlaylist() {
    if (!playlistEl) return;
    tracks.forEach((t, i) => {
        const item = document.createElement("div");
        item.className = "item";
        item.innerHTML = "<span>" + t.title + "</span><span>" + t.artist + "</span>";
        item.onclick = () => switchTrack(i);
        playlistEl.appendChild(item);
    });
}

async function downloadTrack() {
    const t = tracks[current];
    const a = document.createElement("a");
    a.download = t.artist + " - " + t.title + ".mp3";
    if (t.src.startsWith("http")) {
        try {
            const res = await fetch(t.src);
            const blob = await res.blob();
            a.href = URL.createObjectURL(blob);
            a.click();
            URL.revokeObjectURL(a.href);
        } catch (e) {
            window.open(t.src);
        }
        return;
    }
    a.href = t.src;
    a.click();
}

on("play", () => audio.paused ? audio.play() : audio.pause());
on("left", () => switchTrack(current - 1));
on("right", () => switchTrack(current + 1));
on("lyrics-btn", () => lyricsBox && lyricsBox.classList.add("open"));
on("close-lyrics", () => lyricsBox && lyricsBox.classList.remove("open"));
on("download", downloadTrack);

audio.onplay = () => { if (stopIcon) stopIcon.textContent = "❚❚"; };
audio.onpause = () => { if (stopIcon) stopIcon.textContent = "▶"; };
audio.onended = () => switchTrack(current + 1);
audio.onloadedmetadata = () => totalEl.textContent = format(audio.duration);
audio.onerror = () => {
    nameEl.textContent = "Файл не найден";
    artistEl.textContent = tracks[current].src;
};
audio.ontimeupdate = () => {
    if (audio.duration) {
        fill.style.width = (audio.currentTime / audio.duration) * 100 + "%";
    }
    currentEl.textContent = format(audio.currentTime);
};

if (progress) {
    progress.onclick = e => {
        const rect = progress.getBoundingClientRect();
        if (audio.duration) {
            audio.currentTime = ((e.clientX - rect.left) / rect.width) * audio.duration;
        }
    };
}

renderPlaylist();
loadTrack(0);