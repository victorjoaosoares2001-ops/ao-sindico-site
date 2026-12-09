import writeXlsxFile from "write-excel-file/node";

type Cell = string | number | null | undefined;
const h = (v: Cell) => String(v ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Planilha em Excel (.xlsx, abre em Excel, Google Planilhas e celular) ou página pronta para "Salvar como PDF". */
export async function exportTable(formato: string | null, title: string, file: string, header: string[], rows: Cell[][]): Promise<Response> {
  if (formato === "pdf") {
    const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${h(title)}</title><style>
@page{size:A4 landscape;margin:12mm}
body{font-family:Arial,Helvetica,sans-serif;color:#000;margin:0;font-size:9pt}
h1{font-size:13pt;margin:0 0 8px}
table{width:100%;border-collapse:collapse}
th,td{border:1px solid #999;padding:3px 5px;text-align:left;vertical-align:top}
th{background:#eee}
tr{break-inside:avoid}
@media screen{body{padding:16px}}
</style></head><body><h1>${h(title)} (${rows.length})</h1><table><thead><tr>${header.map((c) => `<th>${h(c)}</th>`).join("")}</tr></thead><tbody>${rows
      .map((r) => `<tr>${r.map((c) => `<td>${h(c)}</td>`).join("")}</tr>`)
      .join("")}</tbody></table><script>addEventListener("load",function(){print()})</script></body></html>`;
    return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
  }
  const buffer = await writeXlsxFile(
    [header.map((value) => ({ value, fontWeight: "bold" as const })), ...rows.map((r) => r.map((c) => c ?? null))],
    { columns: header.map(() => ({ width: 24 })), stickyRowsCount: 1 },
  ).toBuffer();
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${file}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
