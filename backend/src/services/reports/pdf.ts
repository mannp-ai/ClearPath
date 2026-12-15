// A small PDF 1.4 writer (text only, Helvetica). Enough for readable reports without adding a dependency.
const W = 612, H = 792, M = 54;

const clean = (s: string) =>
  s.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/…/g, '...').replace(/→/g, '->').replace(/[^\x20-\x7E\xA0-\xFF]/g, '?');
const esc = (s: string) => clean(s).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');

type Style = { size?: number; bold?: boolean; color?: [number, number, number] };

export class Pdf {
  private pages: string[][] = [[]];
  private y = H - M;

  private get page() { return this.pages[this.pages.length - 1]; }
  private ensure(height: number) {
    if (this.y - height < M + 24) { this.pages.push([]); this.y = H - M; }
  }
  private put(text: string, x: number, style: Style) {
    const { size = 10, bold = false, color = [0.04, 0.06, 0.1] } = style;
    this.page.push(`BT /${bold ? 'F2' : 'F1'} ${size} Tf ${color.join(' ')} rg ${x} ${this.y} Td (${esc(text)}) Tj ET`);
  }

  // Splits text into lines that fit the page width (Helvetica averages about half the font size per character).
  wrap(text: string, size: number, width = W - 2 * M): string[] {
    const per = size * 0.5;
    const max = Math.max(10, Math.floor(width / per));
    const out: string[] = [];
    for (const para of clean(text).split('\n')) {
      let line = '';
      for (const word of para.split(/\s+/).filter(Boolean)) {
        if ((line + ' ' + word).trim().length > max) { out.push(line); line = word; } else line = (line + ' ' + word).trim();
      }
      out.push(line);
    }
    return out;
  }

  title(text: string) { this.ensure(40); this.y -= 22; this.put(text, M, { size: 20, bold: true }); this.y -= 8; }
  muted(text: string) { for (const l of this.wrap(text, 9)) { this.ensure(13); this.y -= 13; this.put(l, M, { size: 9, color: [0.33, 0.38, 0.43] }); } }
  heading(text: string) { this.ensure(34); this.y -= 26; this.put(text, M, { size: 13, bold: true }); this.y -= 4; }
  para(text: string, size = 10) { for (const l of this.wrap(text, size)) { this.ensure(size + 4); this.y -= size + 4; this.put(l, M, { size }); } }
  bullets(items: string[], size = 9.5) {
    for (const item of items) {
      const lines = this.wrap(item, size, W - 2 * M - 14);
      lines.forEach((l, i) => { this.ensure(size + 4); this.y -= size + 4; if (i === 0) this.put('-', M, { size }); this.put(l, M + 14, { size }); });
    }
  }
  // Rows of cells; column x positions are fractions of the page width.
  table(header: string[], rows: string[][], cols: number[]) {
    const width = W - 2 * M;
    const row = (cells: string[], bold: boolean) => {
      const wrapped = cells.map((c, i) => this.wrap(c, 9, (width * ((cols[i + 1] ?? 1) - cols[i])) - 6));
      const lines = Math.max(...wrapped.map((w) => w.length));
      this.ensure(lines * 12 + 6);
      for (let n = 0; n < lines; n++) {
        this.y -= 12;
        wrapped.forEach((w, i) => { if (w[n]) this.put(w[n], M + width * cols[i], { size: 9, bold }); });
      }
      this.y -= 4;
      this.page.push(`0.85 0.87 0.9 RG ${M} ${this.y + 2} m ${W - M} ${this.y + 2} l S`);
    };
    row(header, true);
    rows.forEach((r) => row(r, false));
    this.y -= 6;
  }

  build(footer: string): Buffer {
    const objs: string[] = [];
    const add = (body: string) => { objs.push(body); return objs.length; };
    add('<< /Type /Catalog /Pages 2 0 R >>');
    add(''); // pages, filled below
    const f1 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    const f2 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    const pageIds: number[] = [];
    this.pages.forEach((lines, i) => {
      const foot = `BT /F1 8 Tf 0.4 0.45 0.5 rg ${M} 30 Td (${esc(`${footer}  -  Page ${i + 1} of ${this.pages.length}`)}) Tj ET`;
      const stream = [...lines, foot].join('\n');
      const content = add(`<< /Length ${Buffer.byteLength(stream, 'latin1')} >>\nstream\n${stream}\nendstream`);
      pageIds.push(add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R >> >> /Contents ${content} 0 R >>`));
    });
    objs[1] = `<< /Type /Pages /Kids [${pageIds.map((n) => `${n} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;
    let out = '%PDF-1.4\n';
    const offsets: number[] = [];
    objs.forEach((body, i) => { offsets.push(Buffer.byteLength(out, 'latin1')); out += `${i + 1} 0 obj\n${body}\nendobj\n`; });
    const xref = Buffer.byteLength(out, 'latin1');
    out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
    return Buffer.from(out, 'latin1');
  }
}
