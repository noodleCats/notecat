import { describe, expect, it } from "vitest";
import { renderMarkdown } from "@/lib/markdown";

describe("renderMarkdown", () => {
  it("renders common syntax", () => {
    expect(renderMarkdown("# Title")).toContain("<h1>Title</h1>");
    expect(renderMarkdown("**a** _b_ ~~c~~ `d`")).toContain(
      "<strong>a</strong> <em>b</em> <del>c</del> <code>d</code>",
    );
    expect(renderMarkdown("- one\n- two")).toContain("<li>one</li>");
  });

  it("renders tables and task lists", () => {
    expect(renderMarkdown("| a |\n| - |\n| b |")).toContain("<td>b</td>");
    expect(renderMarkdown("- [x] done")).toMatch(
      /<input (?=[^>]*checked)(?=[^>]*disabled)[^>]*type="checkbox"/u,
    );
  });

  it("keeps single line breaks", () => {
    expect(renderMarkdown("one\ntwo")).toContain("one<br>two");
  });

  it("opens links in a new tab", () => {
    expect(renderMarkdown("[cat](https://example.com)")).toContain(
      '<a target="_blank" rel="noopener noreferrer" href="https://example.com">cat</a>',
    );
    expect(renderMarkdown("https://example.com")).toContain(
      'href="https://example.com"',
    );
  });

  it.each([
    "[cat](javascript:alert(1))",
    "[cat](JaVaScRiPt:alert(1))",
    "[cat](javascript&#58;alert(1))",
    "[cat](&#106;avascript:alert(1))",
    "[cat](<java\tscript:alert(1)>)",
    "[cat](data:text/html,hello)",
    "[cat](other.md)",
    "[cat][ref]\n\n[ref]: javascript:alert(1)",
  ])("keeps only the text of %j", (markdown) => {
    expect(renderMarkdown(markdown).trim()).toBe("<p>cat</p>");
  });

  it("only shows images with an absolute URL", () => {
    expect(renderMarkdown("![cat](https://example.com/cat.png)")).toContain(
      '<img src="https://example.com/cat.png" alt="cat">',
    );
    expect(renderMarkdown("![a < b](cat.png)").trim()).toBe("<p>a &lt; b</p>");
  });

  it.each([
    "<script>alert(1)</script>",
    "<img src=x onerror=alert(1)>",
    "text <img src=x onerror=alert(1)> text",
    // Marked leaves text after these tags unescaped when it recognizes HTML
    "<kbd><img src=x onerror=alert(1) //",
    "a <pre><img src=x onerror=alert(1) //",
    "<!-- <img src=x onerror=alert(1)> -->",
    "- <svg onload=alert(1)>",
    "# <svg onload=alert(1)>",
    "| <svg onload=alert(1)> |\n| - |\n| <svg onload=alert(1)> |",
    "![<svg onload=alert(1)>](x)",
    "```\n<svg onload=alert(1)>\n```",
    "`<svg onload=alert(1)>`",
  ])("shows HTML as text in %j", (markdown) => {
    const html = renderMarkdown(markdown);

    expect(html).toContain("&lt;");
    expect(html).not.toMatch(/<(?:script|img|svg|kbd|!--)/u);
  });

  it("doesn't let attributes be broken out of", () => {
    for (const markdown of [
      `[a](<https://example.com/"onclick="alert(1)>)`,
      `[a](https://example.com 'x" onclick="alert(1)')`,
      `![a" onerror="alert(1)](https://example.com)`,
      `![a](https://example.com 'x" onerror="alert(1)')`,
      '```x"onclick="alert(1)\ncode\n```',
    ]) {
      expect(renderMarkdown(markdown)).not.toMatch(/" ?on\w+="/u);
    }
  });
});
