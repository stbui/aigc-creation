export function lookbookAsset(name: string) {
  return new URL(`./lookbook-assets/${name}.webp`, import.meta.url).href;
}

export function lookbookSample(name: string) {
  return { name, url: lookbookAsset(name) };
}
