/* "Chrome on Mac". Rough on purpose: it's a label for the signed-in devices
   list, not a fingerprint. v2 only sees this server, so the browser is
   described here. */
export const describeBrowser = (userAgent: string) => {
  const browser = /Edg\//.test(userAgent)
    ? "Edge"
    : /Chrome\//.test(userAgent)
      ? "Chrome"
      : /Firefox\//.test(userAgent)
        ? "Firefox"
        : /Safari\//.test(userAgent)
          ? "Safari"
          : "Browser";
  const os = /iPhone|iPad/.test(userAgent)
    ? "iPhone"
    : /Android/.test(userAgent)
      ? "Android"
      : /Mac OS X/.test(userAgent)
        ? "Mac"
        : /Windows/.test(userAgent)
          ? "Windows"
          : "";
  return os ? `${browser} on ${os}` : browser;
};

export const webDevice = (request: Request) => ({
  name: describeBrowser(request.headers.get("user-agent") ?? "").slice(0, 80),
  platform: "web" as const,
});
