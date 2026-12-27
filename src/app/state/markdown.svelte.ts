type RenderMarkdown = (markdown: string) => string;

let renderMarkdown = $state.raw<RenderMarkdown | null>(null);

export async function loadMarkdownRenderer() {
  const module = await import("@/lib/markdown");
  renderMarkdown = module.renderMarkdown;
}

export function getMarkdownRenderer(): RenderMarkdown | null {
  return renderMarkdown;
}
