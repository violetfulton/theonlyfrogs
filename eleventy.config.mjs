import dotenv from "dotenv";

dotenv.config();

export default function (eleventyConfig) {
  // ------------------------------------
  // PASSTHROUGH
  // ------------------------------------

  eleventyConfig.addPassthroughCopy({
    "content/assets": "assets",
  });

  // "2026-06-28" -> "28 Jun 2026"
  eleventyConfig.addFilter("day", (value) => {
    const date = new Date(value);
    if (!value || Number.isNaN(date.getTime())) return value || "";
    return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  });

  // ------------------------------------
  // ELEVENTY
  // ------------------------------------

  return {
    dir: {
      input: "content",
      includes: "_includes",
      data: "_data",
      output: "public",
    },

    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
    templateFormats: ["njk", "md", "11ty.js"],
  };
}