import { Marked, Renderer } from "marked";

const LINK_PROTOCOLS = ["http:", "https:", "mailto:", "tel:"];
const IMAGE_PROTOCOLS = ["http:", "https:", "data:"];

/** Relative URLs don't pass, as there's nothing in the app for them to lead to */
function hasProtocol(url: string, protocols: string[]): boolean {
  return URL.canParse(url) && protocols.includes(new URL(url).protocol);
}

const marked = new Marked({
  gfm: true,
  // Notes are often plain text, where a line break is meant to be seen
  breaks: true,
  tokenizer: {
    // The result is used with {@html}, and notes can come from anywhere, so
    // HTML in them is never recognized. It ends up as text, which is escaped
    html: () => undefined,
    tag: () => undefined,
  },
  renderer: {
    link(token) {
      if (!hasProtocol(token.href, LINK_PROTOCOLS))
        return this.parser.parseInline(token.tokens);

      return Renderer.prototype.link
        .call(this, token)
        .replace(/^<a /u, '<a target="_blank" rel="noopener noreferrer" ');
    },
    image(token) {
      if (!hasProtocol(token.href, IMAGE_PROTOCOLS))
        return this.text({ type: "text", raw: token.raw, text: token.text });

      return Renderer.prototype.image.call(this, token);
    },
  },
});

/** Renders Markdown to HTML that is safe to insert into the page */
export function renderMarkdown(markdown: string): string {
  return marked.parse(markdown, { async: false });
}
