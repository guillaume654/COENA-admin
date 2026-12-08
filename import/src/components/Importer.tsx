"use client";

import { useMemo, useRef, useState } from "react";
import {
  CATEGORIES, FORMATS, byCategory, fromApi, HEAD1, HEAD2, mergeFormats, toCsv, toRows,
  type ApiResult, type Format, type Wine,
} from "@/lib/coena-format";

/**
 * Upload → pieces small enough for one server call each (~30 s limit on Amplify) → review table → CSV/XLSX.
 * Spreadsheets are read here (SheetJS); PDFs are split into single pages (pdf-lib); photos are downscaled.
 */

const ROWS_PER_PIECE = 15;
const MIN_ROWS = 3;
const PARALLEL = 4;
const SPREADSHEET = ["xlsx", "xlsm", "xls", "ods", "numbers", "csv", "tsv"];

type Row = { n: number; cells: string[] };
type Piece =
  | { order: number[]; kind: "rows"; sheet: string; head: Row[]; rows: Row[] }
  | { order: number[]; kind: "file"; label: string; mediaType: string; data: string };
type Job = { name: string; summary: string; pieces: Piece[] };

const cmpOrder = (a: number[], b: number[]) => {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const d = (a[i] ?? -1) - (b[i] ?? -1);
    if (d) return d;
  }
  return 0;
};
const line = (r: Row) => `L${r.n}\t${r.cells.join("\t")}`;
function pieceBody(p: Piece, hint: string) {
  if (p.kind === "file") return { kind: "file", mediaType: p.mediaType, data: p.data, hint };
  const first = p.rows[0].n, last = p.rows[p.rows.length - 1].n;
  const text =
    `Onglet « ${p.sheet} » (colonnes séparées par des tabulations).\n` +
    `Premières lignes de l'onglet, pour comprendre les colonnes (ne pas les reprendre si elles sont hors de l'extrait) :\n` +
    `${p.head.map(line).join("\n")}\n\nExtrait à traiter (lignes ${first} à ${last}) :\n${p.rows.map(line).join("\n")}`;
  return { kind: "text", text, hint };
}

function slug(s: string) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "carte";
}
function toBase64(buf: ArrayBuffer | Uint8Array) {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
async function downscale(file: File, max = 2000): Promise<string> {
  const img = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * k);
  canvas.height = Math.round(img.height * k);
  canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob>((res) => canvas.toBlob((b) => res(b!), "image/jpeg", 0.85));
  return toBase64(await blob.arrayBuffer());
}

async function readFile(file: File): Promise<Job> {
  const ext = file.name.split(".").pop()!.toLowerCase();
  const name = file.name.replace(/\.[^.]+$/, "");
  if (SPREADSHEET.includes(ext)) {
    const XLSX = await import("xlsx");
    const wb = XLSX.read(await file.arrayBuffer(), { type: "array" });
    const pieces: Piece[] = [];
    let total = 0;
    for (const sheet of wb.SheetNames) {
      const rows: Row[] = (XLSX.utils.sheet_to_json(wb.Sheets[sheet], { header: 1, blankrows: false, defval: "" }) as unknown[][])
        .map((r, i) => {
          const cells = r.map((c) => String(c).replace(/\s+/g, " ").trim());
          while (cells.length && cells[cells.length - 1] === "") cells.pop();
          return { n: i + 1, cells };
        })
        .filter((r) => r.cells.some((c) => c !== ""));
      if (!rows.length) continue;
      total += rows.length;
      const head = rows.slice(0, 3);
      for (let i = 0; i < rows.length; i += ROWS_PER_PIECE) {
        pieces.push({ order: [pieces.length], kind: "rows", sheet, head, rows: rows.slice(i, i + ROWS_PER_PIECE) });
      }
    }
    if (!pieces.length) throw new Error("Aucune donnée trouvée dans ce fichier.");
    return { name, pieces, summary: `${wb.SheetNames.length} onglet(s), ${total} lignes` };
  }
  if (ext === "txt") {
    const rows = (await file.text()).split(/\r?\n/).map((l, i) => ({ n: i + 1, cells: [l.trim()] })).filter((r) => r.cells[0]);
    const pieces: Piece[] = [];
    for (let i = 0; i < rows.length; i += ROWS_PER_PIECE * 2) {
      pieces.push({ order: [pieces.length], kind: "rows", sheet: "texte", head: [], rows: rows.slice(i, i + ROWS_PER_PIECE * 2) });
    }
    return { name, pieces, summary: `${rows.length} lignes de texte` };
  }
  if (ext === "pdf") {
    const { PDFDocument } = await import("pdf-lib");
    const src = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
    const pieces: Piece[] = [];
    for (let i = 0; i < src.getPageCount(); i++) {
      const one = await PDFDocument.create();
      const [page] = await one.copyPages(src, [i]);
      one.addPage(page);
      const data = toBase64(await one.save());
      if (data.length > 4.5 * 1024 * 1024) throw new Error(`La page ${i + 1} est trop lourde (images en haute définition ?). Exportez le PDF en qualité « web » et réessayez.`);
      pieces.push({ order: [i], kind: "file", label: `page ${i + 1}`, mediaType: "application/pdf", data });
    }
    return { name, pieces, summary: `${pieces.length} page(s)` };
  }
  if (["jpg", "jpeg", "png", "webp", "heic"].includes(ext) || file.type.startsWith("image/")) {
    return { name, pieces: [{ order: [0], kind: "file", label: "photo", mediaType: "image/jpeg", data: await downscale(file) }], summary: "1 photo" };
  }
  throw new Error("Format non reconnu. Pour un document Word, enregistrez-le en PDF.");
}

export function Importer({ defaultName }: { defaultName: string }) {
  const [job, setJob] = useState<Job | null>(null);
  const [fileLabel, setFileLabel] = useState("");
  const [hint, setHint] = useState("");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<{ msg: string; err?: boolean }>({ msg: "" });
  const [wines, setWines] = useState<Wine[] | null>(null);
  const [ignored, setIgnored] = useState<ApiResult["lignes_ignorees"]>([]);
  const [etab, setEtab] = useState(slug(defaultName));
  const [sep, setSep] = useState<";" | ",">(";");
  const [onlyWarn, setOnlyWarn] = useState(false);
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  async function load(file: File) {
    setStatus({ msg: "" }); setProgress(0); setJob(null);
    try {
      const j = await readFile(file);
      setJob(j);
      setFileLabel(`${file.name} — ${j.summary}, ${j.pieces.length} lot(s) à traiter.`);
    } catch (e) {
      setFileLabel("");
      setStatus({ msg: e instanceof Error ? e.message : "Fichier illisible.", err: true });
    }
  }

  async function run() {
    if (!job) return;
    setBusy(true);
    const queue = [...job.pieces];
    const results: { order: number[]; res: ApiResult }[] = [];
    const failed: string[] = [];
    let done = 0, total = queue.length;
    setStatus({ msg: `Structuration en cours… 0 / ${total}` }); setProgress(0.02);

    async function worker() {
      for (let p = queue.shift(); p; p = queue.shift()) {
        let r: Response | undefined;
        try {
          r = await fetch("/api/structurer", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(pieceBody(p, hint)) });
          const j = await r.json().catch(() => ({}));
          if (r.status === 401) { window.location.href = "/login"; return; }
          if (r.ok) results.push({ order: p.order, res: j as ApiResult });
          else if ((r.status === 504 || r.status === 413 || r.status === 502) && p.kind === "rows" && p.rows.length >= MIN_ROWS * 2) {
            // Too slow for one call: split in two and try again.
            const half = Math.ceil(p.rows.length / 2);
            queue.unshift({ ...p, order: [...p.order, 0], rows: p.rows.slice(0, half) }, { ...p, order: [...p.order, 1], rows: p.rows.slice(half) });
            total += 2;
          } else {
            failed.push(`${p.kind === "rows" ? `lignes ${p.rows[0].n}–${p.rows[p.rows.length - 1].n}` : p.label} : ${(j as { error?: string }).error ?? `erreur ${r.status}`}`);
          }
        } catch {
          failed.push(`${p.kind === "rows" ? `lignes ${p.rows[0].n}–${p.rows[p.rows.length - 1].n}` : p.label} : connexion interrompue`);
        }
        done++;
        setProgress(done / total);
        setStatus({ msg: `Structuration en cours… ${done} / ${total}` });
      }
    }
    await Promise.all(Array.from({ length: PARALLEL }, worker));
    results.sort((a, b) => cmpOrder(a.order, b.order));
    setWines(byCategory(mergeFormats(results.flatMap((r) => r.res.vins.map(fromApi)))));
    setIgnored(results.flatMap((r) => r.res.lignes_ignorees));
    setStatus(failed.length
      ? { msg: `Terminé, mais ${failed.length} lot(s) n’ont pas pu être traités (${failed.join(" ; ")}). Relancez pour réessayer.`, err: true }
      : { msg: "Terminé. Vérifiez les lignes surlignées avant de télécharger." });
    setProgress(1);
    setBusy(false);
  }

  function update(i: number, patch: (w: Wine) => void) {
    setWines((ws) => {
      if (!ws) return ws;
      const next = [...ws];
      next[i] = structuredClone(ws[i]);
      patch(next[i]);
      return next;
    });
  }
  const num = (t: string) => { const s = t.replace(/\s|€/g, "").replace(",", "."); return s === "" || isNaN(+s) ? null : +s; };

  const usedFmts = useMemo<Format[]>(() => {
    const f = FORMATS.filter((fm) => wines?.some((w) => w.f[fm]));
    return f.includes("75") ? f : ["75", ...f];
  }, [wines]);

  const fileBase = `${slug(etab)}_import-coena`;
  function download(blob: Blob, name: string) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  async function downloadXlsx() {
    const XLSX = await import("xlsx");
    const ws = XLSX.utils.aoa_to_sheet([HEAD1, HEAD2, ...toRows(wines!).map((r) => r.map((v) => (v === "" ? null : v)))]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Liste des vins - importvins");
    XLSX.writeFile(wb, `${fileBase}.xlsx`);
  }

  const card = "mt-6 rounded-xl border border-border bg-surface p-5 shadow-sm sm:p-6";
  const btn = "rounded-md bg-brand px-4 py-2.5 text-sm font-medium text-brand-foreground hover:opacity-90 disabled:opacity-50";
  const field = "rounded-md border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-brand";
  const warnCount = wines?.filter((w) => w.note).length ?? 0;
  const stock = wines?.reduce((n, w) => n + Object.values(w.f).reduce((m, x) => m + (x?.s ?? 0), 0), 0) ?? 0;

  return (
    <>
      <section className={card}>
        <div
          role="button" tabIndex={0} data-testid="drop"
          onClick={() => input.current?.click()}
          onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && input.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setOver(true); }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => { e.preventDefault(); setOver(false); if (e.dataTransfer.files[0]) load(e.dataTransfer.files[0]); }}
          className={`cursor-pointer rounded-xl border-2 border-dashed px-5 py-10 text-center transition-colors ${over ? "border-brand bg-brand-soft" : "border-border bg-background"}`}
        >
          <p className="font-medium">Glissez votre fichier ici ou cliquez pour le choisir</p>
          <p className="mt-1 text-xs text-muted">.xlsx · .xls · .ods · .numbers · .csv · .txt · .pdf · .jpg · .png</p>
        </div>
        <input ref={input} type="file" className="hidden" data-testid="file"
          accept=".xlsx,.xlsm,.xls,.ods,.numbers,.csv,.tsv,.txt,.pdf,.png,.jpg,.jpeg,.webp,.heic"
          onChange={(e) => e.target.files?.[0] && load(e.target.files[0])} />
        {fileLabel && <p className="mt-3 text-sm" data-testid="file-info">{fileLabel}</p>}
        <div className="mt-4 flex flex-wrap items-end gap-4">
          <label className="flex min-w-72 flex-1 flex-col gap-1 text-xs text-muted">
            Précision utile (facultatif)
            <textarea value={hint} onChange={(e) => setHint(e.target.value)} rows={2} className={field}
              placeholder="Ex. : la colonne « PRIX AJUSTÉ » est le prix carte ; les lignes « MAG » sont des magnums ; ignorer l’onglet Spiritueux." />
          </label>
          <button className={btn} disabled={!job || busy} onClick={run}>{busy ? "Structuration…" : "Structurer la carte"}</button>
        </div>
        <div className="mt-4 h-1.5 overflow-hidden rounded bg-surface-muted">
          <div className="h-full bg-brand transition-all" style={{ width: `${Math.round(progress * 100)}%` }} />
        </div>
        <p data-testid="status" className={`mt-2 min-h-5 text-sm ${status.err ? "text-brand-fine" : "text-muted"}`}>{status.msg}</p>
      </section>

      {wines && (
        <section className={card} data-testid="results">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex gap-8">
              {[[wines.length, "vins"], [warnCount, "à vérifier"], [ignored.length, "lignes ignorées"], [stock, "bouteilles"]].map(([n, l]) => (
                <div key={l}><div className="font-serif text-3xl font-semibold tabular-nums">{n}</div><div className="text-[11px] uppercase tracking-wider text-muted">{l}</div></div>
              ))}
            </div>
            <div className="flex flex-wrap items-end gap-3">
              <label className="flex flex-col gap-1 text-xs text-muted">Établissement
                <input className={field} value={etab} onChange={(e) => setEtab(e.target.value)} />
              </label>
              <label className="flex flex-col gap-1 text-xs text-muted">Séparateur
                <select className={field} value={sep} onChange={(e) => setSep(e.target.value as ";" | ",")}>
                  <option value=";">Point-virgule (Excel FR)</option>
                  <option value=",">Virgule</option>
                </select>
              </label>
              <button className={btn} data-testid="dl-csv"
                onClick={() => download(new Blob([toCsv(wines, sep)], { type: "text/csv;charset=utf-8" }), `${fileBase}.csv`)}>
                Télécharger le CSV
              </button>
              <button data-testid="dl-xlsx" onClick={downloadXlsx}
                className="rounded-md border border-brand px-4 py-2.5 text-sm font-medium text-brand-fine hover:bg-brand-soft">
                Excel (.xlsx)
              </button>
            </div>
          </div>
          <label className="mt-4 flex items-center gap-2 text-sm text-muted">
            <input type="checkbox" checked={onlyWarn} onChange={(e) => setOnlyWarn(e.target.checked)} /> Afficher seulement les lignes à vérifier
          </label>
          <div className="mt-3 max-h-[68vh] overflow-auto rounded-lg border border-border">
            <table className="w-full border-collapse text-[13px]">
              <thead className="sticky top-0 z-10 bg-surface-muted text-left">
                <tr>
                  {["#", "Catégorie", "Pays", "Région", "Appellation", "Domaine – cuvée", "Millés."].map((h) => <th key={h} className="whitespace-nowrap px-2 py-2 font-medium">{h}</th>)}
                  {usedFmts.flatMap((fm) => [`${fm} cl achat`, `${fm} cl vente`, `${fm} cl stock`]).map((h) => <th key={h} className="whitespace-nowrap px-2 py-2 font-medium">{h}</th>)}
                  {["Verre", "Bio", "À vérifier", "Source", ""].map((h) => <th key={h} className="whitespace-nowrap px-2 py-2 font-medium">{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {wines.map((w, i) => (onlyWarn && !w.note ? null : (
                  <tr key={w.id} className={`border-t border-border align-top ${w.note ? "bg-[#fff6dc] dark:bg-[#2a2310]" : ""}`}>
                    <td className="px-2 py-1.5 text-muted">{i + 1}</td>
                    <td className="px-1 py-1">
                      <select value={w.cat} onChange={(e) => update(i, (x) => { x.cat = +e.target.value; })} className="rounded border border-border bg-surface px-1 py-0.5 text-xs">
                        {CATEGORIES.map((c, j) => <option key={j} value={j}>{c}</option>)}
                      </select>
                    </td>
                    {(["pays", "region", "appellation", "domaine", "millesime"] as const).map((k) => (
                      <td key={k} className="px-1 py-1">
                        <input value={w[k]} onChange={(e) => update(i, (x) => { x[k] = e.target.value; })}
                          className="w-full min-w-16 rounded border border-transparent bg-transparent px-1 py-0.5 hover:border-border focus:border-brand focus:outline-none"
                          style={{ minWidth: k === "domaine" ? 260 : k === "appellation" ? 160 : k === "millesime" ? 56 : 110 }} />
                      </td>
                    ))}
                    {usedFmts.flatMap((fm) => (["a", "v", "s"] as const).map((s) => (
                      <td key={fm + s} className="px-1 py-1">
                        <input inputMode="decimal" defaultValue={w.f[fm]?.[s] ?? ""}
                          onBlur={(e) => update(i, (x) => {
                            const cur = x.f[fm] ?? { a: null, v: null, s: null };
                            cur[s] = num(e.target.value);
                            if (cur.a == null && cur.v == null && cur.s == null) delete x.f[fm]; else x.f[fm] = cur;
                          })}
                          className="w-16 rounded border border-transparent bg-transparent px-1 py-0.5 text-right tabular-nums hover:border-border focus:border-brand focus:outline-none" />
                      </td>
                    )))}
                    <td className="px-1 py-1">
                      <input inputMode="decimal" defaultValue={w.verre ?? ""} onBlur={(e) => update(i, (x) => { x.verre = num(e.target.value); })}
                        className="w-14 rounded border border-transparent bg-transparent px-1 py-0.5 text-right hover:border-border focus:border-brand focus:outline-none" />
                    </td>
                    <td className="px-2 py-1.5"><input type="checkbox" checked={w.bio} onChange={(e) => update(i, (x) => { x.bio = e.target.checked; })} /></td>
                    <td className="min-w-56 px-1 py-1">
                      <input value={w.note} onChange={(e) => update(i, (x) => { x.note = e.target.value; })}
                        className="w-full rounded border border-transparent bg-transparent px-1 py-0.5 text-xs text-[#7a5a00] hover:border-border focus:border-brand focus:outline-none dark:text-[#e0c060]" />
                    </td>
                    <td className="max-w-56 px-2 py-1.5 text-[11px] text-muted">{w.source}</td>
                    <td className="px-1 py-1">
                      <button title="Retirer cette ligne" onClick={() => setWines((ws) => ws!.filter((_, j) => j !== i))} className="px-1 text-muted hover:text-brand-fine">✕</button>
                    </td>
                  </tr>
                )))}
              </tbody>
            </table>
          </div>
          {ignored.length > 0 && (
            <details className="mt-4 text-sm">
              <summary className="cursor-pointer">{ignored.length} ligne(s) ignorée(s) (spiritueux, titres, lignes vides…)</summary>
              <ul className="mt-2 list-disc pl-6 text-muted">{ignored.map((x, i) => <li key={i}>{x.source} — {x.raison}</li>)}</ul>
            </details>
          )}
        </section>
      )}
    </>
  );
}
