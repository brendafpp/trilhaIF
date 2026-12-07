import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default async function Icone() {
  const svg = await readFile(join(process.cwd(), "public/icone.svg"), "base64");
  return new ImageResponse(
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`data:image/svg+xml;base64,${svg}`} alt="" width={180} height={180} />,
    size,
  );
}
