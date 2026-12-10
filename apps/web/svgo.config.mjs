/** Settings for `pnpm svg:optimize`, which shrinks artwork/ into public/. */
const svgoConfig = {
  // Repeat the clean-up until the file stops getting smaller.
  multipass: true,
  // One decimal is a tenth of a pixel, too small to see in these drawings.
  floatPrecision: 1,
  plugins: [
    {
      name: "preset-default",
      params: {
        overrides: {
          // Pages pick pieces of a drawing by id, so ids must stay as written.
          cleanupIds: false,
        },
      },
    },
  ],
}

export default svgoConfig
