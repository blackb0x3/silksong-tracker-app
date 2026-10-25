/** Shared map sheet is optional in source builds; decode once without mounting hidden tabs. */
export async function decodeStartupArtwork(url: string | null) {
  if (!url) return;
  const image = new Image();
  image.src = url;
  await image.decode();
}
