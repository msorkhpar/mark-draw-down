// The editor's markup: the bar, the toolbar, the palette, the conflict notice and the two panes.
import { esc } from "../../core/text";
import { label, type Labels } from "../dom";

export function markup(id: string, labels: Labels): string {
  const L = (name: string, fallback: string) => esc(label(labels, name, fallback));
  return `
    <div class="note-bar">
      <h2 id="${id}-title" data-mdd="title">Note</h2>
      <a class="btn" data-mdd="link" target="_blank" rel="noopener">${L("openLink", "Open the source ↗")}</a>
      <button type="button" class="btn note-meta" data-mdd="meta" title="Change the note's title and tags">🏷 Title and tags</button>
      <code class="note-path" data-mdd="path"></code>
      <span class="note-status" data-mdd="status" role="status"></span>
      <span class="note-panes-switch" role="group" aria-label="Show">
        <button type="button" class="btn" data-pane-btn="write" title="Only the text you write">✎ Write</button>
        <button type="button" class="btn" data-pane-btn="both" title="Writing and the rendered note side by side">◫ Side by side</button>
        <button type="button" class="btn" data-pane-btn="preview" title="Only the rendered note">👁 Preview</button>
      </span>
      <span data-mdd="bar-extra" hidden></span>
      <button type="button" class="btn note-delete" data-mdd="delete">Delete</button>
      <button type="button" class="btn" data-mdd="save" title="Save (Ctrl+S). It also saves itself 2 seconds after you stop typing.">Save</button>
      <button type="button" class="btn primary" data-mdd="close">Close</button>
    </div>
    <div class="note-tools" role="toolbar" aria-label="Format and insert">
      <span class="note-tool-group">
        <button type="button" class="btn" data-tool="bold" title="Bold"><strong>B</strong></button>
        <button type="button" class="btn" data-tool="italic" title="Italic"><em>I</em></button>
        <button type="button" class="btn" data-tool="h2" title="Heading">H2</button>
        <button type="button" class="btn" data-tool="h3" title="Subheading">H3</button>
      </span>
      <span class="note-tool-group">
        <button type="button" class="btn" data-tool="bullet" title="Bullet list">• List</button>
        <button type="button" class="btn" data-tool="number" title="Numbered list">1. List</button>
        <button type="button" class="btn" data-tool="check" title="Checklist">☑ To do</button>
        <button type="button" class="btn" data-tool="quote" title="Quote">❝ Quote</button>
        <button type="button" class="btn" data-tool="link" title="Link">🔗 Link</button>
      </span>
      <span class="note-tool-group">
        <select data-mdd="lang" aria-label="Language of the code block"></select>
        <button type="button" class="btn" data-tool="code" title="A code block in the language picked">{ } Code</button>
        <button type="button" class="btn" data-tool="inlinecode" title="Code inside a sentence: \`x\`">Inline code</button>
      </span>
      <span class="note-tool-group">
        <span class="note-table-wrap">
          <button type="button" class="btn" data-mdd="table-open" aria-expanded="false" aria-controls="${id}-table" title="Insert a table: pick its size">▦ Table ▾</button>
          <div class="note-table-grid" id="${id}-table" data-mdd="table-grid" hidden>
            <div class="tg-cells" data-mdd="table-cells"></div>
            <p class="tg-size" data-mdd="table-size"></p>
            <div class="tg-exact">
              <label>Rows <input type="number" data-mdd="table-rows" min="1" max="50" value="2"></label>
              <label>Columns <input type="number" data-mdd="table-cols" min="1" max="12" value="3"></label>
              <button type="button" class="btn primary" data-mdd="table-insert">Insert</button>
            </div>
          </div>
        </span>
        <button type="button" class="btn" data-palette="math" aria-expanded="false" title="Formulas: pick one by how it looks">∑ Formula ▾</button>
        <button type="button" class="btn" data-palette="diagram" aria-expanded="false" title="Diagrams: start one, or add pieces to it">◇ Diagram ▾</button>
        <button type="button" class="btn" data-mdd="picture" title="Add pictures from this device (or paste or drop them into the text). Several make a slideshow." hidden>🖼 Picture</button>
        <button type="button" class="btn" data-mdd="slides" title="A slideshow: pictures one at a time, each with its caption. Inside a slideshow, edits that one." hidden>🎞 Slideshow</button>
        <button type="button" class="btn" data-mdd="sketch" title="Draw a sketch in Excalidraw, with icons for AWS, Kafka, Kubernetes, databases… (needs the internet)" hidden>✏ Sketch</button>
        <button type="button" class="btn" data-palette="markdown" aria-expanded="false" title="More: key insight, pitfall, fold, ready-made tables">＋ More ▾</button>
      </span>
    </div>
    <div class="note-palette" data-mdd="palette" hidden>
      <div class="pal-tabs">
        <button type="button" class="btn" data-palette="math" data-tab="math">∑ Formula</button>
        <button type="button" class="btn" data-palette="diagram" data-tab="diagram">◇ Diagram</button>
        <button type="button" class="btn" data-palette="markdown" data-tab="markdown">＋ More</button>
        <button type="button" class="btn pal-close" data-mdd="palette-close" aria-label="Close the palette">✕</button>
      </div>
      <div class="pal-body" data-mdd="palette-body"></div>
    </div>
    <div class="note-conflict" data-mdd="conflict" hidden>
      <p><strong>This note was changed outside the editor</strong> (in another editor, or another tab) since you opened it. Below is the file as it is now; your text is still in the editor.</p>
      <div class="note-conflict-acts">
        <button type="button" class="btn primary" data-act="mine">Keep mine (overwrite the file)</button>
        <button type="button" class="btn" data-act="theirs">Take the file's (drop mine)</button>
        <button type="button" class="btn" data-act="copy">Copy mine</button>
      </div>
      <div class="note-conflict-file note-view md"></div>
    </div>
    <div class="note-panes" data-mdd="panes">
      <div class="note-src" data-mdd="src"></div>
      <div class="note-preview note-view md" data-mdd="preview" aria-label="Preview"></div>
    </div>`;
}

