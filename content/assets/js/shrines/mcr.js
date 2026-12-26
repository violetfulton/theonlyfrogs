// The music box. To add a song, add a line here.
const songs = [
  { name: "Helena", src: "https://file.garden/Z-MKjN_jtlFpOvgR/mcr-helena-box.mp3" },
  { name: "Welcome to the Black Parade", src: "https://file.garden/Z-MKjN_jtlFpOvgR/mcr-blackparade-box.mp3" },
  { name: "Mama", src: "https://file.garden/Z-MKjN_jtlFpOvgR/mcr-mama-box.mp3" },
  { name: "Disenchanted", src: "https://file.garden/Z-MKjN_jtlFpOvgR/mcr-disenchanted-box.mp3" },
];
const box = document.querySelector("[data-musicbox]");
const title = box.querySelector("[data-song]");
const button = box.querySelector("[data-play]");
const audio = new Audio();
audio.volume = 0.3;
audio.preload = "none";
let current = 0;

function load(index) {
  current = (index + songs.length) % songs.length;
  audio.src = songs[current].src;
}
async function play() {
  title.textContent = songs[current].name;
  try {
    await audio.play();
  } catch (error) {
    if (error.name !== "AbortError") title.textContent = "it's stuck, try another!"; // skipping quickly aborts, that's fine
  }
}
function step(by) {
  load(current + by);
  play();
}

button.addEventListener("click", () => (audio.paused ? play() : audio.pause()));
box.querySelectorAll("[data-step]").forEach((arrow) => arrow.addEventListener("click", () => step(Number(arrow.dataset.step))));
audio.addEventListener("ended", () => step(1));
audio.addEventListener("play", () => { box.classList.add("playing"); button.textContent = "❚❚ pause"; });
audio.addEventListener("pause", () => { box.classList.remove("playing"); button.textContent = "▶ play"; });
load(0);
