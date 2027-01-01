import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const manifestPath = resolve(process.cwd(), "static/manifest.webmanifest");
const appShell = readFileSync(resolve(process.cwd(), "src/app.html"), "utf8");
const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as {
  name: string;
  short_name: string;
  start_url: string;
  scope: string;
  display: string;
  theme_color: string;
  background_color: string;
  id: string;
  display_override: string[];
  orientation: string;
  categories: string[];
  icons: Array<{ src: string; sizes: string; type: string; purpose: string }>;
};

describe("PWA manifest", () => {
  it("declares installable metadata for Android and iOS browsers", () => {
    expect(appShell).toContain(
      '<meta name="mobile-web-app-capable" content="yes" />',
    );
    expect(appShell).toContain(
      '<meta name="apple-mobile-web-app-capable" content="yes" />',
    );
  });

  it("defines a standalone app with relative paths for GitHub Pages", () => {
    expect(manifest.name).toBe("MeshSpace — 3D Model Viewer");
    expect(manifest.short_name).toBe("MeshSpace");
    expect(manifest.start_url).toBe("./");
    expect(manifest.scope).toBe("./");
    expect(manifest.display).toBe("standalone");
  });

  it("provides 192px and 512px raster icons plus a scalable vector fallback", () => {
    expect(manifest.icons).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          src: "./icons/meshspace-192.png",
          sizes: "192x192",
          type: "image/png",
          purpose: "any",
        }),
        expect.objectContaining({
          src: "./icons/meshspace-512.png",
          sizes: "512x512",
          type: "image/png",
          purpose: "any",
        }),
        expect.objectContaining({
          src: "./icons/meshspace.svg",
          sizes: "any",
          type: "image/svg+xml",
          purpose: "any maskable",
        }),
      ]),
    );

    for (const icon of manifest.icons) {
      expect(
        existsSync(
          resolve(process.cwd(), "static", icon.src.replace(/^\.\//, "")),
        ),
      ).toBe(true);
    }
  });

  it("bundles the detailed CC0 wristwatch model as a self-contained local GLB", () => {
    const model = readFileSync(
      resolve(process.cwd(), "static/models/wristwatch.glb"),
    );
    expect(model.byteLength).toBe(1_205_756);
    expect(model.toString("ascii", 0, 4)).toBe("glTF");
    expect(model.readUInt32LE(4)).toBe(2);
    expect(model.readUInt32LE(8)).toBe(model.byteLength);

    const jsonLength = model.readUInt32LE(12);
    expect(model.readUInt32LE(16)).toBe(0x4e4f534a);
    const document = JSON.parse(
      model
        .subarray(20, 20 + jsonLength)
        .toString()
        .trim(),
    ) as {
      asset: { version: string };
      nodes: Array<{ name?: string }>;
      meshes: Array<{
        primitives: Array<{
          indices?: number;
          attributes: { POSITION: number };
        }>;
      }>;
      accessors: Array<{ count: number }>;
      buffers: Array<{ uri?: string }>;
      images: Array<{ uri?: string; bufferView?: number }>;
      textures: unknown[];
      extensionsRequired?: string[];
    };

    const triangleCount = document.meshes.reduce(
      (total, mesh) =>
        total +
        mesh.primitives.reduce((meshTotal, primitive) => {
          const elementCount =
            primitive.indices === undefined
              ? document.accessors[primitive.attributes.POSITION]!.count
              : document.accessors[primitive.indices]!.count;
          return meshTotal + elementCount / 3;
        }, 0),
      0,
    );

    expect(document.asset.version).toBe("2.0");
    expect(document.nodes.map((node) => node.name)).toEqual(
      expect.arrayContaining([
        "wristwatch_body",
        "wristwatch_crystal",
        "wristwatch_hand_hour",
        "wristwatch_hand_minute",
        "wristwatch_hand_second",
      ]),
    );
    expect(document.images).toHaveLength(3);
    expect(
      document.images.every(
        (image) => image.bufferView !== undefined && image.uri === undefined,
      ),
    ).toBe(true);
    expect(document.buffers.every((buffer) => buffer.uri === undefined)).toBe(
      true,
    );
    expect(document.textures).toHaveLength(3);
    expect(document.extensionsRequired ?? []).toEqual([]);
    expect(triangleCount).toBe(14_822);
  });

  it("declares a stable standalone installation identity and orientation", () => {
    expect(manifest.id).toBe("./");
    expect(manifest.display_override).toEqual(["standalone", "minimal-ui"]);
    expect(manifest.orientation).toBe("any");
    expect(manifest.categories).toEqual(
      expect.arrayContaining(["productivity", "utilities"]),
    );
    expect(manifest.scope).toBe("./");
  });

  it("keeps browser chrome theme color aligned with manifest colors", () => {
    expect(appShell).toContain('<meta name="theme-color" content="#101114" />');
    expect(manifest.theme_color).toBe("#101114");
    expect(manifest.background_color).toBe("#101114");
  });
});
