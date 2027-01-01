import { describe, expect, it } from "vitest";
import {
  shouldCacheResponse,
  shouldDeleteCache,
  shouldHandleServiceWorkerRequest,
} from "./service-worker-policy";

const sameOrigin = {
  method: "GET",
  requestOrigin: "https://example.test",
  scopeOrigin: "https://example.test",
  mode: "cors",
  destination: "script",
  pathname: "/MeshSpace/_app/entry.js",
  startupModelPath: "/MeshSpace/models/wristwatch.glb",
};

describe("service worker request boundary", () => {
  it("handles same-origin GET navigation, app assets and the startup model", () => {
    expect(
      shouldHandleServiceWorkerRequest({
        ...sameOrigin,
        mode: "navigate",
        destination: "",
      }),
    ).toBe(true);
    expect(shouldHandleServiceWorkerRequest(sameOrigin)).toBe(true);
    expect(
      shouldHandleServiceWorkerRequest({
        ...sameOrigin,
        destination: "",
        pathname: "/MeshSpace/models/wristwatch.glb",
      }),
    ).toBe(true);
  });

  it("does not intercept mutations or cross-origin requests", () => {
    expect(
      shouldHandleServiceWorkerRequest({ ...sameOrigin, method: "POST" }),
    ).toBe(false);
    expect(
      shouldHandleServiceWorkerRequest({
        ...sameOrigin,
        requestOrigin: "https://third-party.test",
      }),
    ).toBe(false);
  });

  it("does not intercept unrelated same-origin fetches or media destinations", () => {
    expect(
      shouldHandleServiceWorkerRequest({
        ...sameOrigin,
        destination: "",
        pathname: "/MeshSpace/api/data",
      }),
    ).toBe(false);
    expect(
      shouldHandleServiceWorkerRequest({
        ...sameOrigin,
        destination: "video",
      }),
    ).toBe(false);
  });
});

describe("service worker cache lifecycle", () => {
  it("caches only successful same-origin basic responses", () => {
    expect(shouldCacheResponse(200, "basic")).toBe(true);
    expect(shouldCacheResponse(204, "basic")).toBe(true);
    expect(shouldCacheResponse(404, "basic")).toBe(false);
    expect(shouldCacheResponse(200, "opaque")).toBe(false);
    expect(shouldCacheResponse(200, "cors")).toBe(false);
  });

  it("removes old MeshSpace shell versions and the retired preset cache only", () => {
    expect(shouldDeleteCache("meshspace-shell-v1", "meshspace-shell-v2")).toBe(
      true,
    );
    expect(shouldDeleteCache("meshspace-shell-v2", "meshspace-shell-v2")).toBe(
      false,
    );
    expect(
      shouldDeleteCache("meshspace-preset-assets-v1", "meshspace-shell-v2"),
    ).toBe(true);
    expect(shouldDeleteCache("unrelated-cache", "meshspace-shell-v2")).toBe(
      false,
    );
  });
});
