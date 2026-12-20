/**
 * Pays et régions codés dans COENA : collection MongoDB `Country` (base DigitalMenu-Database), lue le 20/12/2026.
 * COENA ne range correctement un vin que si pays et région ont exactement ces noms (Italie en italien, Rhone sans accent…).
 */
export const COENA_REGIONS: Record<string, string[]> = {
  "France": ["Alsace", "Beaujolais", "Bordeaux", "Bourgogne", "Champagne", "Corse", "Jura", "Languedoc-Roussillon", "Loire", "Normandie", "Provence", "Rhone", "Savoie", "Sud-Ouest", "Autre"],
  "Italie": ["Abruzzo", "Basilicata", "Calabria", "Campania", "Emilia-Romagna", "Friuli-Venezia Giulia", "Lazio", "Liguria", "Lombardia", "Marche", "Molise", "Piemonte", "Puglia", "Sardegna", "Sicilia", "Super Tuscan", "Toscana", "Trentino Alto Adige", "Umbria", "Valle d Aosta", "Veneto", "Autre"],
  "Espagne": ["Andalucia", "Aragon", "Bierzo", "Catalonia", "Castilla y Leon", "Campo De Borja", "Costers Del Segre", "Extremadura", "Galicia", "Jerez", "La Mancha", "Levante", "Madrid", "Majorca", "Malaga", "Montsant", "Navarra", "Penedes", "Priorat", "Rias Baixas", "Ribera Del Duero", "Ribera Del Guadiana", "Ribeiro", "Rioja", "Rueda", "Somontano", "Terra Alta", "Toro", "Valencia", "Valdepenas", "Yecla", "Autre"],
  "Etats-Unis": ["California", "Central Valley", "Columbia Valley", "Napa Valley", "Sonoma Valley", "Oregon", "Washington", "Autre"],
  "Afrique du Sud": ["Bot River Valley", "Breede River Valley", "Cape Point", "Cape South Coast", "Coastal Region", "Elgin", "Franschoek", "Paarl", "Stellenbosch", "Swartland", "Walker Bay", "Western Cape", "Autre"],
  "Allemagne": ["Baden", "Moselle", "Nahe", "Pfalz", "Rheingau", "Rheinhessen", "Sachsen", "Württemberg", "Autre"],
  "Australie": ["Barossa Valley", "Eden Valley", "McLaren Vale", "New South Wales", "Queensland", "Rutherglen", "South Australia", "Tasmania", "Victoria", "West Australia", "Autre"],
  "Angleterre": ["Hampshire", "Kent", "Sussex", "Autre"],
  "Argentine": ["Catamarca", "La Rioja", "Mendoza", "Patagonia", "San Juan", "Salta", "Tucuman", "Autre"],
  "Arménie": ["Vayotz Dzor", "Autre"],
  "Autriche": ["Burgenland", "Kamptal", "NiederOsterreich", "Steiermark", "Styrie", "Vienne", "Wachau", "Weinviertel", "Wagram", "Autre"],
  "Belgique": ["Flanders", "Limburg", "Wallonie", "Autre"],
  "Bosnie-Herzégovine": ["Banja Luka", "Fojnica Vitez", "Citluk Medugorje", "Mostar", "Trebinje", "Autre"],
  "Brésil": ["Autre"],
  "Bulgarie": ["Mer Noire", "Plaine Danube", "Vallée de la Struma", "Vallée de la Thrace", "Vallée des Roses", "Autre"],
  "Canada": ["Nova Scotia", "Okanagan Valley", "Ontario", "Quebec", "Autre"],
  "Chili": ["Aconcagua", "Casablanca Valley", "Central Valley", "Elqui Valley", "Colchagua Valley", "Maipo Valley", "Autre"],
  "Croatie": ["Cachapol Valley", "Central", "Dalmatia", "Istria", "Maipo Valley", "Slavonia", "Autre"],
  "Géorgie": ["Adjara", "Guria", "Imereti", "Kakheti", "Kartli", "Samagrelo", "Autre"],
  "Grèce": ["Central", "Crete", "Iles de la mer d’Egée", "Iles Ioniennes", "Macédoine", "Nemea", "Péloponnèse", "Santorini", "Autre"],
  "Hongrie": ["Badacsony", "Balaton", "Eger", "Etyek-Buda", "Matra", "Pannonhalma", "Somlo", "Sopron", "Szekszard", "Tokaj", "Villany", "Autre"],
  "Israel": ["Bethlehem", "Coastal Plain", "Galilée", "Monts de Judée", "Negev", "Plateau du Golan", "Samson", "Vallée de la Sharon", "Autre"],
  "Kosovo": ["Autre"],
  "Liban": ["Batroun", "Ghazir", "Jezzine", "Mont Liban", "Nabatieh", "Vallée de la Bekaa", "Autre"],
  "Luxembourg": ["Grevenmacher", "Luxembourg", "Moselle", "Remich", "Schengen", "Wormeldange", "Autre"],
  "Macédoine": ["Autre"],
  "Maroc": ["Angad", "Beni M'Tir", "Beni Sadden", "Benslimane", "Berkane", "Chellah", "Coteaux de l'Atlas", "Doukkala", "Essaouira", "Guerrouane", "Meknès", "Rabat", "Rharb", "Sahel", "Sais", "Zaer", "Zemmour", "Zenata", "Zerhoun", "Autre"],
  "Mexique": ["Aguascalientes", "Baja California", "Chihuahua", "Coahuila", "Guanajuato", "Queretaro", "Zacatecas", "Moctezuma", "Autre"],
  "Moldavie": ["Codru", "Stefan Voda", "Valul lui Traian", "Autre"],
  "Nouvelle Zélande": ["Auckland", "Central Otago", "Marlborough", "Western Cape", "Autre"],
  "Pays-Bas": ["Autre"],
  "Portugal": ["Alentejano", "Algarve", "Dao", "Douro", "Duriense", "Lisboa", "Madere", "Moncao", "Minho", "Porto", "Stubal", "Trejo", "Autre"],
  "Perou": ["Autre"],
  "Roumanie": ["Banat", "Crisana", "Dobrogea", "Maramures", "Moldova", "Muntenia", "Oltenia", "Transylvania", "Autre"],
  "Slovaquie": ["Juznoslovenska", "Malokarpatska", "Nitrianska", "Stredoslovenska", "Tokaj", "Vychodoslovenska", "Autre"],
  "Slovénie": ["Bela krajina", "Bizeljsko-Sremic", "Dolenjska", "Goriska Brda", "Kras", "Prekmurje", "Slovenska Istra", "Stajerska Slovenija", "Vipavska dolina", "Autre"],
  "Suisse": ["Argovie", "Bâle", "Berne", "Fribourg", "Geneve", "Grisons", "Jura", "Lavaux", "Lucerne", "Neuchâtel", "Schaffhouse", "Tessin", "Thurgovie", "Twann", "Valais", "Vaud", "Vully", "Zurich", "Autre"],
  "Syrie": ["Latakia", "Damas", "Autre"],
  "Turquie": ["Anatolia", "Avanos Coast", "Autre"],
  "Ukraine": ["Crimee", "Northern Prichernomoria", "South Bessarabia", "Zakarpatie", "Autre"],
  "Uruguay": ["Autre"],
  "Autre": ["Autre"],
};

/** Autres noms de pays vus sur les cartes. Clés « à plat » (voir flat). */
const PAYS_ALIASES: Record<string, string> = {
  usa: "Etats-Unis", etatsunis: "Etats-Unis", unitedstates: "Etats-Unis", nouvellezelande: "Nouvelle Zélande",
  newzealand: "Nouvelle Zélande", peru: "Perou", israel: "Israel", royaumeuni: "Angleterre", uk: "Angleterre",
  england: "Angleterre", italy: "Italie", italia: "Italie", spain: "Espagne", espana: "Espagne", germany: "Allemagne",
  deutschland: "Allemagne", southafrica: "Afrique du Sud", australia: "Australie", austria: "Autriche",
  osterreich: "Autriche", morocco: "Maroc", chile: "Chili", argentina: "Argentine", georgia: "Géorgie",
  greece: "Grèce", lebanon: "Liban", switzerland: "Suisse", hungary: "Hongrie", macedoinedunord: "Macédoine",
};

/** Noms français ou usuels des régions → nom COENA. Clés « à plat ». */
const REGION_ALIASES: Record<string, Record<string, string>> = {
  France: { valleedelaloire: "Loire", valdeloire: "Loire", loirevalley: "Loire", valleedurhone: "Rhone",
    cotesdurhone: "Rhone", rhonevalley: "Rhone", languedoc: "Languedoc-Roussillon", roussillon: "Languedoc-Roussillon",
    sudouest: "Sud-Ouest", burgundy: "Bourgogne" },
  Italie: { abruzzes: "Abruzzo", basilicate: "Basilicata", calabre: "Calabria", campanie: "Campania",
    emilieromagne: "Emilia-Romagna", frioul: "Friuli-Venezia Giulia", frioulvenetiejulienne: "Friuli-Venezia Giulia",
    latium: "Lazio", ligurie: "Liguria", lombardie: "Lombardia", marches: "Marche", piemont: "Piemonte",
    pouilles: "Puglia", sardaigne: "Sardegna", sicile: "Sicilia", toscane: "Toscana", tuscany: "Toscana",
    trentinhautadige: "Trentino Alto Adige", trentinoaltoadige: "Trentino Alto Adige", ombrie: "Umbria",
    valdaoste: "Valle d Aosta", valleedaoste: "Valle d Aosta", valledaosta: "Valle d Aosta", venetie: "Veneto" },
  Espagne: { andalousie: "Andalucia", catalogne: "Catalonia", cataluna: "Catalonia", castilleetleon: "Castilla y Leon",
    galice: "Galicia", navarre: "Navarra", majorque: "Majorca", mallorca: "Majorca", xeres: "Jerez", valence: "Valencia" },
  Allemagne: { bade: "Baden", mosel: "Moselle", palatinat: "Pfalz", hesserhenane: "Rheinhessen", saxe: "Sachsen",
    wurtemberg: "Württemberg" },
  Autriche: { basseautriche: "NiederOsterreich", niederosterreich: "NiederOsterreich" },
  Portugal: { alentejo: "Alentejano", madere: "Madere", madeira: "Madere", setubal: "Stubal", peninsuladesetubal: "Stubal",
    tejo: "Trejo", vinhoverde: "Minho" },
  "Etats-Unis": { californie: "California", oregon: "Oregon", etatdewashington: "Washington" },
  Australie: { tasmanie: "Tasmania", australiemeridionale: "South Australia", australieoccidentale: "West Australia",
    nouvellegallesdusud: "New South Wales" },
  "Afrique du Sud": { franschhoek: "Franschoek" },
  Hongrie: { tokaji: "Tokaj" },
  Liban: { bekaa: "Vallée de la Bekaa", bekaavalley: "Vallée de la Bekaa" },
  Maroc: { gharb: "Rharb", saiss: "Sais" },
};

/** Sans accents, casse, apostrophes, tirets ni espaces : « Zaër » = « zaer », « Beni M'tir » = « benimtir ». */
const flat = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");

/** Nom de pays COENA, ou le nom reçu s'il n'est pas dans la liste. */
export function coenaPays(pays: string): string {
  const k = flat(pays);
  return Object.keys(COENA_REGIONS).find((p) => flat(p) === k) ?? PAYS_ALIASES[k] ?? pays.trim();
}

/**
 * Ramène pays et région aux noms exacts de COENA (« Toscane » → « Toscana », « AOG Guerrouane » → « Guerrouane »).
 * Ce qui reste hors liste est gardé tel quel, avec une note à vérifier.
 */
export function regionDuPays(paysRecu: string, region: string): { pays: string; region: string; note?: string } {
  const pays = coenaPays(paysRecu);
  const liste = COENA_REGIONS[pays];
  if (!liste) return { pays, region, note: `Pays « ${pays} » absent de COENA : à choisir dans l’app` };
  const k = flat(region.replace(/^\s*(AOG|AOC|DOCG|DOC|DO|AVA)\s+/i, ""));
  const found = liste.find((r) => flat(r) === k) ?? REGION_ALIASES[pays]?.[k];
  if (found) return { pays, region: found };
  return { pays, region, note: `Région « ${region} » absente de COENA (${pays}) : à choisir dans l’app` };
}

/** Pour le prompt : chaque pays avec ses régions. */
export function regionsPourPrompt(): string {
  return Object.entries(COENA_REGIONS).map(([p, l]) => `${p} : ${l.join(", ")}`).join("\n");
}
