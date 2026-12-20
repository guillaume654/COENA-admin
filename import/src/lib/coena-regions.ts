/**
 * Régions codées dans COENA (collection MongoDB `country`), par pays. COENA n'affiche correctement que ces noms.
 * Pour l'instant : le Maroc, relevé dans l'app iPad. À compléter avec l'export de la collection.
 */
export const COENA_REGIONS: Record<string, string[]> = {
  Maroc: [
    "Angad", "Beni M'Tir", "Beni Sadden", "Benslimane", "Berkane", "Chellah", "Coteaux de l'Atlas", "Doukkala",
    "Essaouira", "Guerrouane", "Meknès", "Rabat", "Rharb", "Sahel", "Sais", "Zaer", "Zemmour", "Zenata", "Zerhoun",
    "Autre",
  ],
};

/** Autres graphies vues sur les étiquettes et les cartes. */
const ALIASES: Record<string, Record<string, string>> = {
  Maroc: { gharb: "Rharb", saiss: "Sais", meknes: "Meknès" },
};

/** Sans accents, casse, apostrophes, tirets ni espaces : « Zaër » = « zaer », « Beni M'tir » = « benimtir ». */
const flat = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");

/**
 * Ramène la région au nom exact de la liste COENA du pays (« Zaër » → « Zaer », « AOG Guerrouane » → « Guerrouane »).
 * Si le pays a une liste et que la région n'y est pas, garde la région et renvoie une note à vérifier.
 */
export function regionDuPays(pays: string, region: string): { region: string; note?: string } {
  const liste = COENA_REGIONS[pays.trim()];
  if (!liste) return { region };
  const k = flat(region.replace(/^\s*(AOG|AOC)\s+/i, ""));
  const found = liste.find((r) => flat(r) === k) ?? ALIASES[pays.trim()]?.[k];
  if (found) return { region: found };
  return { region, note: `Région « ${region} » absente de la liste COENA (${pays.trim()}) : à choisir dans l’app` };
}

/** Lignes du prompt : les régions imposées pour chaque pays qui a une liste. */
export function regionsPourPrompt(): string {
  return Object.entries(COENA_REGIONS).map(([p, l]) => `${p} : ${l.join(", ")}`).join(" ; ");
}
