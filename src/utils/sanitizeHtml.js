// Strict allowlist HTML sanitizer to mitigate stored/DOM XSS in rich-text fields
// (blogs, course descriptions, job descriptions, events, workshops).

const ALLOWED_TAGS = new Set([
  "p", "br", "hr", "div", "span",
  "h1", "h2", "h3", "h4", "h5", "h6",
  "strong", "b", "em", "i", "u", "s", "del", "ins", "mark", "small", "sub", "sup",
  "ul", "ol", "li", "dl", "dt", "dd",
  "blockquote", "pre", "code",
  "a", "img",
  "table", "thead", "tbody", "tfoot", "tr", "th", "td", "caption", "colgroup", "col",
]);

const DROP_WITH_CONTENT_TAGS = new Set([
  "script", "style", "iframe", "frame", "frameset", "object", "embed",
  "applet", "svg", "math", "noscript", "template", "form", "input", "button",
  "textarea", "select", "option", "meta", "link", "base",
]);

const ALLOWED_ATTRS = new Set([
  "class", "title", "alt", "colspan", "rowspan", "scope", "align",
  "width", "height", "start", "type", "reversed", "style",
  "href", "target", "rel", "src", "loading", "decoding",
]);

const SAFE_URL_PROTOCOLS = new Set(["http:", "https:", "mailto:", "tel:"]);

const isSafeUrl = (value, { allowDataImage = false } = {}) => {
  if (!value) return false;
  const trimmed = String(value).trim();
  if (!trimmed) return false;
  // Allow relative paths (but not protocol-relative //evil.com)
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  if (trimmed.startsWith("#") || trimmed.startsWith("./") || trimmed.startsWith("../")) return true;
  if (allowDataImage && /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(trimmed)) {
    return true;
  }
  try {
    const parsed = new URL(trimmed, "https://www.careerfast.in");
    return SAFE_URL_PROTOCOLS.has(parsed.protocol.toLowerCase());
  } catch {
    return false;
  }
};

const sanitizeStyle = (styleValue) => {
  if (!styleValue) return "";
  // Strip CSS expressions, url(), @import, behavior, moz-binding
  const cleaned = String(styleValue)
    .split(";")
    .map((rule) => rule.trim())
    .filter((rule) => {
      if (!rule) return false;
      const lower = rule.toLowerCase();
      if (
        lower.includes("expression") ||
        lower.includes("javascript:") ||
        lower.includes("vbscript:") ||
        lower.includes("url(") ||
        lower.includes("@import") ||
        lower.includes("behavior:") ||
        lower.includes("-moz-binding")
      ) {
        return false;
      }
      return /^[a-z-]+\s*:/i.test(rule);
    })
    .join("; ");
  return cleaned;
};

const serverSideStripUnsafeHtml = (raw) => {
  return String(raw)
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(script|style|iframe|object|embed|svg|math|form|noscript|template)\b[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<(script|style|iframe|object|embed|svg|math|form|meta|link|base|input|button|textarea|select)\b[^>]*\/?>/gi, "")
    .replace(/\s+on[a-z0-9_-]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/\b(href|src|xlink:href|formaction)\s*=\s*(["'])\s*(javascript:|vbscript:|data:text\/html)[^"']*\2/gi, "$1=\"#\"")
    .replace(/\b(href|src|xlink:href|formaction)\s*=\s*(javascript:|vbscript:|data:text\/html)[^\s>]*/gi, "$1=\"#\"")
    .replace(/\s+style\s*=\s*("([^"]*)"|'([^']*)')/gi, (_, _q, dq, sq) => {
      const safeStyle = sanitizeStyle(dq !== undefined ? dq : sq);
      return safeStyle ? ` style="${safeStyle}"` : "";
    });
};

export function sanitizeHtml(input) {
  if (!input) return "";
  const raw = String(input).replace(/&nbsp;|\u00A0/g, " ");

  if (typeof window === "undefined" || typeof DOMParser === "undefined") {
    return serverSideStripUnsafeHtml(raw);
  }

  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(`<body>${raw}</body>`, "text/html");
    const root = doc.body;

    const cleanNode = (node) => {
      const children = Array.from(node.childNodes);
      for (const child of children) {
        if (child.nodeType === 8) {
          // Remove comments
          node.removeChild(child);
          continue;
        }
        if (child.nodeType !== 1) continue;

        const tag = child.tagName.toLowerCase();

        if (DROP_WITH_CONTENT_TAGS.has(tag)) {
          node.removeChild(child);
          continue;
        }

        if (!ALLOWED_TAGS.has(tag)) {
          // Unwrap unknown tag while sanitizing its descendants
          cleanNode(child);
          while (child.firstChild) {
            node.insertBefore(child.firstChild, child);
          }
          node.removeChild(child);
          continue;
        }

        const attrs = Array.from(child.attributes);
        for (const attr of attrs) {
          const name = attr.name.toLowerCase();
          if (name.startsWith("on") || !ALLOWED_ATTRS.has(name)) {
            child.removeAttribute(attr.name);
            continue;
          }
          if (name === "href") {
            if (!isSafeUrl(attr.value, { allowDataImage: false })) {
              child.removeAttribute(attr.name);
            }
          } else if (name === "src") {
            if (tag !== "img" || !isSafeUrl(attr.value, { allowDataImage: true })) {
              child.removeAttribute(attr.name);
            }
          } else if (name === "style") {
            const safeStyle = sanitizeStyle(attr.value);
            if (safeStyle) {
              child.setAttribute("style", safeStyle);
            } else {
              child.removeAttribute("style");
            }
          }
        }

        if (tag === "a" && child.getAttribute("target") === "_blank") {
          child.setAttribute("rel", "noopener noreferrer");
        }

        cleanNode(child);
      }
    };

    cleanNode(root);
    return root.innerHTML;
  } catch {
    return serverSideStripUnsafeHtml(raw);
  }
}

export function safeJsonLd(data) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
