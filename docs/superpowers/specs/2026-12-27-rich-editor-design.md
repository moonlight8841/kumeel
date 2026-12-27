# Visual writing editor: design

Date: 2026-12-27 · Status: approved by the owner ("موافق إذا كان هذا هو المنطقي", i.e. "agreed, if this is the sensible way").

## Intent

The owner wants writing tools like Word or LibreOffice: text size, colour, headings. This applies to both editors, the Writings notebook in the admin panel and members' contributions in the member space. The agreed approach is a visual editor where you see the result as it will be published, but with **controlled** tools that follow the site's identity, not free sizes and colours. Free formatting breaks the identity, becomes unreadable in night mode, and translates badly.

## Goals

1. A visual editor (Tiptap 3, MIT) with this toolbar:
   - **Paragraph style:** normal text / main heading / sub-heading / minor heading / prominent lead / small note.
   - Bold, italic, underline.
   - Bulleted list, numbered list, quote, separator.
   - Link, accepting only `https://` or a path inside the site.
   - Highlight in three identity colours: gold, olive, copper.
   - Undo and redo, and a word count.
2. Text is saved in the site's existing simple format, so published content keeps working and is never injected as HTML. Every element is drawn as a React element.
3. **The shared format, extended:**
   - Blocks: `## ` / `### ` / `#### ` headings, `> ` quote, `- ` list, `1. ` numbered list, `---` separator, `^^ ` prominent lead, `.. ` small note.
   - Inline: `**bold**`, `*italic*`, `__underline__`, `[text](link)`, `==gold==`, `=+olive+=`, `=~copper~=`.
4. **One renderer:** `TextDocument` renders the extended format everywhere: writings, contributions, answers and the preview. Community contributions are displayed in this format from now on. Old contributions contain no marks, so they're unaffected.
5. The editor loads on demand (`React.lazy`) only inside the admin panel and the member area. Public pages don't carry its weight.

## Out of scope

- Free font sizes, free colours and font choice (rejected; see the intent above).
- Images inside the text, footnotes and alignment. The text direction follows the language automatically.

## Approaches

- **A) Tiptap with conversion to and from the simple format (chosen):** visual, the content stays safe and simple, and it works with the existing translation and rendering.
- **B) A text box with a toolbar that inserts marks:** this is what exists today in the notebook, and it isn't visual. That's what the owner noticed.
- **C) Storing HTML:** needs sanitising on every display, and breaks translation and the current format. Rejected.

## Decisions

- `src/lib/rich-text.ts` holds pure functions: `markdownToHtml(md)` to load the editor, with full escaping, and `docToMarkdown(json)` to save from the editor. Both are tested both ways in Node: what we save, we read back the same.
- `TextDocument` gains the new marks, renders links with `rel="noopener noreferrer"`, and rejects any link that isn't `https:` or `/`.
- `RichEditor` (lazy-loaded) is used in `NotebookEditor` (replacing the text box) and `MemberSpace` (the contribution body).
- The two highlight-colour variables are added to `tokens.css` for the light and dark themes.

## Left to the builder

- The order and icons of the toolbar buttons, following the admin panel's style.

## Changes during building (after review)

- **Italic is `''text''`** (two single quotes), not `*text*`. A single asterisk is ambiguous next to the bold mark, as in `***`.
- **Old texts are never reinterpreted.** Every text saved by the visual editor starts with an invisible character (`U+2063`). Only text carrying this marker is displayed in the new format. Everything published before the editor, including community contributions, keeps the old renderer exactly. In the editor it opens with its original meaning: plain text loads as literal text, and the old format keeps only its `##`, lists, quotes and bold.
- **Shapes the format can't hold are forbidden by the editor itself:** no nested lists, and only paragraphs inside a quote. A line break inside a quote or a lead keeps the block's prefix on every line.
