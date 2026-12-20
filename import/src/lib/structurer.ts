import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { FORMATS, type ApiResult } from "./coena-format";
import { regionsPourPrompt } from "./coena-regions";

/**
 * Turns one piece of a wine list (spreadsheet rows as text, one PDF page, or one photo) into COENA wines,
 * with Claude and a JSON schema the answer must follow.
 *
 * Amplify Hosting cuts server requests at about 30 seconds, so the browser sends small pieces
 * and splits a piece again when it times out. Each call must stay well under that limit.
 */

const client = new Anthropic(); // reads ANTHROPIC_API_KEY

export class StructurerError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

const nullableNumber = { type: ["number", "null"] };
const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["vins", "lignes_ignorees"],
  properties: {
    vins: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["source", "categorie", "pays", "region", "appellation", "domaine", "millesime",
          "formats", "prix_verre", "bio", "biodynamie", "naturel", "a_verifier"],
        properties: {
          source: { type: "string" },
          categorie: { type: "integer", enum: [0, 1, 2, 3, 4] },
          pays: { type: "string" },
          region: { type: "string" },
          appellation: { type: "string" },
          domaine: { type: "string" },
          millesime: { type: "string" },
          formats: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["format", "prix_achat", "prix_vente", "stock"],
              properties: {
                format: { type: "string", enum: [...FORMATS] },
                prix_achat: nullableNumber,
                prix_vente: nullableNumber,
                stock: { type: ["integer", "null"] },
              },
            },
          },
          prix_verre: nullableNumber,
          bio: { type: "boolean" },
          biodynamie: { type: "boolean" },
          naturel: { type: "boolean" },
          a_verifier: { type: ["string", "null"] },
        },
      },
    },
    lignes_ignorees: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["source", "raison"],
        properties: { source: { type: "string" }, raison: { type: "string" } },
      },
    },
  },
};

// Same shape, checked again on our side before it reaches the browser.
const Result = z.object({
  vins: z.array(z.object({
    source: z.string(),
    categorie: z.number().int().min(0).max(4),
    pays: z.string(),
    region: z.string(),
    appellation: z.string(),
    domaine: z.string(),
    millesime: z.string(),
    formats: z.array(z.object({
      format: z.enum(FORMATS),
      prix_achat: z.number().nullable(),
      prix_vente: z.number().nullable(),
      stock: z.number().int().nullable(),
    })),
    prix_verre: z.number().nullable(),
    bio: z.boolean(),
    biodynamie: z.boolean(),
    naturel: z.boolean(),
    a_verifier: z.string().nullable(),
  })),
  lignes_ignorees: z.array(z.object({ source: z.string(), raison: z.string() })),
});

const SYSTEM = `Tu es sommelier et tu prépares l'import d'une carte des vins dans COENA, une carte des vins sur iPad.
On te donne un extrait d'une carte des vins ou d'un inventaire de cave, dans un format quelconque (tableur converti en texte, page de PDF, photo). Les colonnes sont souvent mal nommées, décalées ou mélangées : déduis le sens de chaque valeur d'après son contenu, pas d'après l'en-tête seul.

Pour chaque vin, renvoie une entrée. COENA regroupe les vins par pays, puis région, puis appellation, et affiche ensuite le champ « domaine » : ces quatre champs doivent donc être propres et cohérents d'une ligne à l'autre.
- pays : en français (France, Italie, Espagne, Allemagne, Portugal…).
- region : la grande région viticole, toujours écrite de la même façon : Champagne, Bourgogne, Bordeaux, Loire, Rhone (sans accent), Alsace, Jura, Savoie, Provence, Corse, Languedoc-Roussillon, Sud-Ouest, Beaujolais ; hors de France, la région usuelle (Toscane, Piémont, Moselle, Douro…).
- Pour ces pays, region doit être exactement un nom de la liste COENA : ${regionsPourPrompt()}. Prends l'appellation d'origine (AOG) de l'étiquette si elle est dans la liste (« AOG Guerrouane » → Guerrouane), sinon la région où se trouve le domaine (ex. Les Domaines Amal et leur gamme Carat → Zaer, Médaillon d'Ouled Thaleb → Benslimane, S de Siroua → Zenata, Château Roslane → Meknès). Si tu ne la connais pas avec certitude, mets « Autre » et signale-le dans a_verifier ; n'écris jamais le nom du pays comme région.
- appellation : le nom officiel, orthographe correcte, sans « AOC/AOP » (Sancerre, Pouilly-Fumé, Saint-Aubin 1er Cru, Champagne, IGP Pays d'Oc, Vin de France…). Mets le niveau de cru dans l'appellation (« Meursault 1er Cru », « Alsace Grand Cru »), le climat ou lieu-dit va dans le domaine.
- domaine : « Producteur – Cuvée/climat », nom du producteur corrigé (ex. « ALPHOSE MELLOT, SATTELITTE » → « Alphonse Mellot – Satellite »). S'il n'y a pas de cuvée, le producteur seul.
- Champagnes (region Champagne) : COENA les regroupe déjà sous la région, donc appellation = la maison (« Agrapart & Fils », « Dom Pérignon », « Louis Roederer ») et domaine = la cuvée, avec le style s'il est donné (« 7 Crus, Extra Brut », « Blanc de Blancs Extra Brut »). Le niveau de cru va dans le domaine (« Vénus Grand Cru, Brut Nature »). Si la cuvée n'est pas indiquée, mets la maison seule dans domaine et signale-le dans a_verifier.
- categorie : 0 effervescents et vins d'apéritif (Champagne, crémant…), 1 rouge, 2 blanc, 3 rosé, 4 vins de dessert/moelleux/liquoreux. Si la couleur manque, déduis-la de l'appellation quand elle est sans ambiguïté, sinon choisis la plus probable et signale-le dans a_verifier.
- millesime : l'année sur 4 chiffres, ou "" pour un non-millésimé ou inconnu. Un millésime écrit dans le nom de la cuvée (« Grande Dame 2015 ») va ici.
- formats : un élément par contenant présent sur la ligne. 75 par défaut ; magnum = 150, jéroboam/double magnum = 300, demi-bouteille = 37.5, 50 cl = 50. prix_achat = prix d'achat HT, prix_vente = prix de vente sur la carte (si un « prix ajusté » existe il remplace le prix calculé ; un prix calculé à 0 vaut null), stock = nombre de bouteilles. Valeur absente ou illisible (« ? ») : null.
- prix_verre : prix au verre s'il est indiqué, sinon null.
- bio / biodynamie / naturel : true seulement si la source l'indique.
- source : le texte d'origine de la ligne, abrégé à 80 caractères.
- a_verifier : une phrase courte quand tu as corrigé ou déduit quelque chose d'incertain (producteur supposé, appellation corrigée, couleur devinée, doublon probable), sinon null. Ne signale pas les simples corrections d'orthographe.

N'invente aucun chiffre : prix et stocks viennent uniquement de la source. N'invente pas de producteur que rien n'indique ; laisse alors l'appellation ou la cuvée seule dans domaine et signale-le.
Mets dans lignes_ignorees (avec la raison) les lignes qui ne sont pas des vins : spiritueux, bières, softs, titres de section, totaux, lignes vides ou sans information exploitable.
Conserve l'ordre de la source. Traite toutes les lignes de l'extrait, sans en sauter.`;

export type Piece =
  | { kind: "text"; text: string; hint?: string }
  | { kind: "file"; mediaType: string; data: string; hint?: string };

export async function structurer(piece: Piece, signal: AbortSignal): Promise<ApiResult> {
  const hint = piece.hint ? `\n\nPrécision de l'utilisateur : ${piece.hint.slice(0, 1000)}` : "";
  let content: Anthropic.Beta.BetaContentBlockParam[];
  if (piece.kind === "text") {
    content = [{ type: "text", text: `Extrait à structurer :\n\n${piece.text}${hint}` }];
  } else if (piece.mediaType === "application/pdf") {
    content = [
      { type: "document", source: { type: "base64", media_type: "application/pdf", data: piece.data } },
      { type: "text", text: `Structure tous les vins de cette page.${hint}` },
    ];
  } else if (piece.mediaType === "image/jpeg" || piece.mediaType === "image/png" || piece.mediaType === "image/webp") {
    content = [
      { type: "image", source: { type: "base64", media_type: piece.mediaType, data: piece.data } },
      { type: "text", text: `Structure tous les vins de cette image.${hint}` },
    ];
  } else {
    throw new StructurerError("Type de contenu non pris en charge.", 400);
  }

  const stream = client.beta.messages.stream(
    {
      model: "claude-opus-5-5",
      max_tokens: 16000,
      // If the model declines, the API retries on another model by itself.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: SYSTEM,
      // Low effort keeps each piece fast enough for Amplify's request limit.
      output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } },
      messages: [{ role: "user", content }],
    },
    { signal },
  );
  const msg = await stream.finalMessage();

  if (msg.stop_reason === "refusal") throw new StructurerError("Ce contenu n’a pas pu être traité.", 422);
  if (msg.stop_reason === "max_tokens") throw new StructurerError("Extrait trop long.", 413);
  const text = msg.content.map((b) => (b.type === "text" ? b.text : "")).join("");
  return Result.parse(JSON.parse(text));
}
