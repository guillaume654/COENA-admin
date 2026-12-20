/**
 * COENA import format: the 53 columns of the template "FRA - Importation d'une liste de vins-v3.xlsx",
 * with its two header rows. Shared by the browser (export) and the server (types).
 */

import { regionDuPays } from "./coena-regions";

export const FORMATS = ["300", "150", "75", "50", "37.5"] as const;
export type Format = (typeof FORMATS)[number];

/** What /api/structurer returns for each wine. */
export type ApiWine = {
  source: string;
  categorie: number;
  pays: string;
  region: string;
  appellation: string;
  domaine: string;
  millesime: string;
  formats: { format: Format; prix_achat: number | null; prix_vente: number | null; stock: number | null }[];
  prix_verre: number | null;
  bio: boolean;
  biodynamie: boolean;
  naturel: boolean;
  a_verifier: string | null;
};
export type ApiResult = { vins: ApiWine[]; lignes_ignorees: { source: string; raison: string }[] };

/** One row of the review table. */
export type Wine = {
  /** Stable key for the review table. */
  id: number;
  cat: number;
  pays: string;
  region: string;
  appellation: string;
  domaine: string;
  millesime: string;
  f: Partial<Record<Format, { a: number | null; v: number | null; s: number | null }>>;
  verre: number | null;
  bio: boolean;
  biodyn: boolean;
  naturel: boolean;
  note: string;
  source: string;
};

export const CATEGORIES = ["0 Apéritif / effervescent", "1 Rouge", "2 Blanc", "3 Rosé", "4 Dessert"];

// The template's first header cell uses non-breaking spaces: kept as-is so the file matches byte for byte.
export const HEAD1: (string | null)[] = [null, null, "Catégories : 0: Vin Apéritif |  1: Rouge | 2: Blanc |  3: Rosé |  4: Vin dessert", null, null, null, null, null, null, "Notes de dégustation  ", null, null, "Accords mets", null, null, "Description du domaine", null, null, null, "Description du viticulteur, methodes de production", null, null, null, "Localisation en cave", null, null, "Bouteille 300cl", null, null, "Bouteille 150cl", null, null, "Bouteille 75cl", null, null, "Demi-Bouteille 50cl", null, null, "Demi-Bouteille 37.5cl", null, null, "Verre", null, null, null, null, "Vins Biologiques", null, null, null, null, null, null];
export const HEAD2: string[] = ["Photo bouteille (xx.png)", "BIN", "Catégorie ", "Pays", "Region", "Appellation", "Domaine/ Viticulteur", "Millesime", "Cave", " Notes dégustation FRA", " Notes dégustation ENG", " Notes dégustation GER", " Accords mets FRA", " Accords mets ENG", " Accords mets GER", " Texte Domaine FRA", " Texte Domaine ENG", " Texte Domaine GER", "Photo Domaine (Dxx.jpg)", "Texte Viticulteur FRA", "Texte Viticulteur ENG", "Texte Viticulteur GER", "Photo Viticulteur (Vxx.jpg)", "Zone", "Rangée", "Colonne", "300cl Prix achat", "300cl Prix vente", "300cl Stock Initial", "150cl Prix achat", "150cl Prix vente", "150cl Stock Initial", "75cl Prix achat", "75cl Prix vente", "Stock Initial", "50cl Prix achat", "50cl Prix vente", "50cl Stock Initial", "37.5cl Prix achat", "37.5cl Prix vente", "37.5cl Stock Initial", "prix verre", "carte midi", "carte soir", "Sélection du sommelier", "sans alcool", "Agri Bio", "Biodynamie", "Naturel", "Categorie Oenorium", "Note Robert Parker ", "Note Wine Spectator ", "Medaille d'or Année "];

/** First column (purchase price) of each format; sale price and stock follow. */
const FMT_COL: Record<Format, number> = { "300": 26, "150": 29, "75": 32, "50": 35, "37.5": 38 };

// Noms de région du data model COENA : la Loire et le Rhône y sont « Loire » et « Rhone » (sans accent).
const REGION_ALIASES: [RegExp, string][] = [[/^(vall[ée]e de la loire|val de loire|loire valley|loire)$/i, "Loire"], [/^(vall[ée]e du rh[ôo]ne|rh[ôo]ne valley|rh[ôo]ne)$/i, "Rhone"]];
export function coenaRegion(r: string): string {
  const t = r.trim();
  for (const [re, name] of REGION_ALIASES) if (re.test(t)) return name;
  return t;
}

/**
 * Champagnes: "Champagne" is already the region, so COENA shows the house as the appellation and the cuvée as the
 * domaine ("Agrapart & Fils" / "7 Crus, Extra Brut"). Applied on our side too, in case the answer still has
 * appellation "Champagne" and domaine "House – Cuvée". Returns a note when the cuvée is missing.
 */
export function coenaChampagne(region: string, appellation: string, domaine: string): { appellation: string; domaine: string; note?: string } {
  const m = /^champagne\b\s*(.*)$/i.exec(appellation.trim());
  if (region !== "Champagne" || !m) return { appellation, domaine };
  const [house, ...rest] = domaine.split(/\s+[–—-]\s+/);
  let cuvee = rest.join(" – ").trim();
  const cru = m[1].trim(); // "Champagne Grand Cru" → "Grand Cru" goes with the cuvée
  if (cru && !cuvee.toLowerCase().includes(cru.toLowerCase())) cuvee = [cuvee, cru].filter(Boolean).join(", ");
  if (!cuvee) return { appellation: house.trim(), domaine: house.trim(), note: "Cuvée non précisée" };
  return { appellation: house.trim(), domaine: cuvee };
}

let nextId = 1;

export function fromApi(v: ApiWine): Wine {
  const f: Wine["f"] = {};
  for (const x of v.formats) f[x.format] = { a: x.prix_achat, v: x.prix_vente, s: x.stock };
  const rp = regionDuPays(v.pays, coenaRegion(v.region));
  const region = rp.region;
  const ch = coenaChampagne(region, v.appellation, v.domaine);
  return {
    id: nextId++,
    cat: v.categorie, pays: rp.pays, region, appellation: ch.appellation, domaine: ch.domaine,
    millesime: v.millesime, f, verre: v.prix_verre, bio: v.bio, biodyn: v.biodynamie, naturel: v.naturel,
    note: [v.a_verifier ?? ch.note, rp.note].filter(Boolean).join(" · "), source: v.source,
  };
}

/** The same wine (category + appellation + domaine + vintage) in several formats becomes one row. */
export function mergeFormats(list: Wine[]): Wine[] {
  const out: Wine[] = [];
  const idx = new Map<string, number>();
  for (const w of list) {
    const k = [w.cat, w.appellation, w.domaine, w.millesime].join("|").toLowerCase();
    const t = idx.has(k) ? out[idx.get(k)!] : undefined;
    const fmts = Object.keys(w.f) as Format[];
    if (t && fmts.every((fm) => !t.f[fm])) {
      Object.assign(t.f, w.f);
      if (w.note) t.note = [t.note, w.note].filter(Boolean).join(" · ");
      t.bio ||= w.bio; t.biodyn ||= w.biodyn; t.naturel ||= w.naturel; t.verre ??= w.verre;
    } else {
      if (t && !w.note) w.note = "Doublon probable d’une ligne précédente";
      if (!idx.has(k)) idx.set(k, out.length);
      out.push(w);
    }
  }
  return out;
}

/** Ignores accents and case, so "Côte-Rôtie" sorts like "cote-rotie". Same rule as the Saint-Roch script. */
const sortKey = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const cmp = (a: string, b: string) => { const x = sortKey(a), y = sortKey(b); return x < y ? -1 : x > y ? 1 : 0; };

/**
 * Order of the COENA file: category (0 apéritif / sparkling first), then country, region and appellation.
 * The sort is stable, so wines of one appellation keep the order of the source list.
 */
export function byCategory(wines: Wine[]): Wine[] {
  return [...wines].sort((x, y) =>
    x.cat - y.cat || cmp(x.pays, y.pays) || cmp(x.region, y.region) || cmp(x.appellation, y.appellation));
}

export function toRows(wines: Wine[]): (string | number)[][] {
  return byCategory(wines).map((w) => {
    const r: (string | number)[] = new Array(HEAD2.length).fill("");
    r[2] = w.cat; r[3] = w.pays; r[4] = w.region; r[5] = w.appellation; r[6] = w.domaine; r[7] = w.millesime;
    for (const [fm, x] of Object.entries(w.f) as [Format, NonNullable<Wine["f"][Format]>][]) {
      const c = FMT_COL[fm];
      r[c] = x.a ?? ""; r[c + 1] = x.v ?? ""; r[c + 2] = x.s ?? "";
    }
    r[41] = w.verre ?? "";
    if (w.bio) r[46] = 1;
    if (w.biodyn) r[47] = 1;
    if (w.naturel) r[48] = 1;
    return r;
  });
}

export function toCsv(wines: Wine[], sep: ";" | ","): string {
  const cell = (v: string | number | null) => {
    if (v == null) return "";
    const s = typeof v === "number" ? String(Math.round(v * 100) / 100) : v;
    return /["\n\r]/.test(s) || s.includes(sep) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [HEAD1, HEAD2, ...toRows(wines)].map((r) => r.map(cell).join(sep));
  return "﻿" + lines.join("\r\n") + "\r\n";
}
