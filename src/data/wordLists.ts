export type LanguageCode = "en" | "es" | "fr" | "de";

export const LANGUAGES: { code: LanguageCode; label: string }[] = [
  { code: "en", label: "English" },
  { code: "es", label: "Spanish" },
  { code: "fr", label: "French" },
  { code: "de", label: "German" },
];

import { WORDS as EN_WORDS } from "./words";

const ES_WORDS: string[] = [
  "sol",
  "luna",
  "mar",
  "cielo",
  "tierra",
  "fuego",
  "agua",
  "aire",
  "bosque",
  "montaña",
  "rio",
  "ciudad",
  "amigo",
  "familia",
  "sueño",
  "libro",
  "casa",
  "canción",
  "luz",
  "sombra",
];

const FR_WORDS: string[] = [
  "soleil",
  "lune",
  "mer",
  "ciel",
  "terre",
  "feu",
  "eau",
  "air",
  "forêt",
  "montagne",
  "rivière",
  "ville",
  "ami",
  "famille",
  "rêve",
  "livre",
  "maison",
  "chanson",
  "lumière",
  "ombre",
];

const DE_WORDS: string[] = [
  "sonne",
  "mond",
  "meer",
  "himmel",
  "erde",
  "feuer",
  "wasser",
  "luft",
  "wald",
  "berg",
  "fluss",
  "stadt",
  "freund",
  "familie",
  "traum",
  "buch",
  "haus",
  "lied",
  "licht",
  "schatten",
];

export const WORD_LISTS: Record<LanguageCode, string[]> = {
  en: EN_WORDS,
  es: ES_WORDS,
  fr: FR_WORDS,
  de: DE_WORDS,
};
