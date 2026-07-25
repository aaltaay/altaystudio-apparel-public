const ALLOWED_TAGS = new Set([
  'p', 'br', 'strong', 'b', 'em', 'i', 'u', 'ul', 'ol', 'li',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'span', 'div', 'a'
]);

const ALLOWED_ATTRS: Record<string, Set<string>> = {
  'a': new Set(['href', 'target', 'rel']),
  '*': new Set(['class'])
};

export function sanitizeHtml(html: string): string {
  if (!html) return '';

  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');

  sanitizeNode(doc.body);

  return doc.body.innerHTML;
}

function sanitizeNode(node: Node): void {
  const childNodes = Array.from(node.childNodes);

  for (const child of childNodes) {
    if (child.nodeType === Node.ELEMENT_NODE) {
      const element = child as Element;
      const tagName = element.tagName.toLowerCase();

      if (!ALLOWED_TAGS.has(tagName)) {
        const fragment = document.createDocumentFragment();
        while (element.firstChild) {
          fragment.appendChild(element.firstChild);
        }
        element.replaceWith(fragment);
        sanitizeNode(node);
        return;
      }

      const attrs = Array.from(element.attributes);
      for (const attr of attrs) {
        const attrName = attr.name.toLowerCase();

        if (attrName.startsWith('on')) {
          element.removeAttribute(attr.name);
          continue;
        }

        const tagAllowed = ALLOWED_ATTRS[tagName];
        const globalAllowed = ALLOWED_ATTRS['*'];

        if (!tagAllowed?.has(attrName) && !globalAllowed?.has(attrName)) {
          element.removeAttribute(attr.name);
          continue;
        }

        if (attrName === 'href') {
          const value = attr.value.toLowerCase().trim();
          if (value.startsWith('javascript:') || value.startsWith('data:')) {
            element.removeAttribute(attr.name);
          }
        }
      }

      if (tagName === 'a') {
        element.setAttribute('rel', 'noopener noreferrer');
      }

      sanitizeNode(element);
    }
  }
}
