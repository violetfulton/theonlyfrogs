import fs from "node:fs";

// Anything dropped in these folders shows up in that shrine's scrapbook box by itself.
const list = (name) => {
  const folder = `content/assets/imgs/${name}`;
  if (!fs.existsSync(folder)) return [];
  return fs.readdirSync(folder)
    .filter((file) => /\.(gif|png|jpe?g|webp)$/i.test(file))
    .sort()
    .map((file) => `/assets/imgs/${name}/${encodeURIComponent(file)}`);
};

export default () => ({ mcr: list("mcr"), twilight: list("twilight") });
