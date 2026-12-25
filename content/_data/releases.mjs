import fs from "fs";

// "The Used (2)" → "The Used": Discogs adds numbers when names clash
const artistName = (artists = []) =>
  artists.map((a) => `${(a.anv || a.name).replace(/ \(\d+\)$/, "")}${a.join ? (a.join === "," ? ", " : ` ${a.join} `) : ""}`).join("").trim() || "Unknown";

const addedLabel = (value) =>
  value ? new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "";

export default function () {
  const cacheFile = "./content/_data/discogsCache.json";
  if (!fs.existsSync(cacheFile)) {
    console.warn("⚠️ Discogs cache not found, using fallback");
    return [];
  }

  try {
    const data = JSON.parse(fs.readFileSync(cacheFile, "utf-8"));
    return data.map(({ basic_information: info, rating, date_added }) => ({
      title: info.title,
      artist: artistName(info.artists),
      year: info.year || "N/A",
      format: info.formats?.[0]?.name || "CD",
      genres: (info.genres || []).join(", "),
      label: (info.labels?.[0]?.name || "").replace(/ \(\d+\)$/, ""),
      image: info.cover_image,
      added: date_added || "",
      addedLabel: addedLabel(date_added),
      userRating: rating > 0 ? rating : null,
    }));
  } catch (err) {
    console.error("❌ Error reading Discogs cache:", err);
    return [];
  }
}
