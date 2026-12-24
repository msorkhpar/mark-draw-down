// Pictures scaled down in the page before they are sent anywhere.

/** `file` drawn at most `maxSide` on its longest side, as `type(scale)`; the file itself when `keep(scale)` says so. */
export async function scaled(file: Blob, maxSide: number, choose: (scale: number) => { keep: boolean; type: string; quality: number }): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const how = choose(scale);
  if (how.keep) return file;
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return (await new Promise<Blob | null>(r => c.toBlob(r, how.type, how.quality))) || file;
}

export const dataOf = (blob: Blob) => new Promise<string>((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(String(r.result).split(",")[1] || "");
  r.onerror = reject;
  r.readAsDataURL(blob);
});
