export const FALSE_FRIENDS: { french: string; means: string; notGerman: string; instead: string }[] = [
  { french: "la librairie", means: "die Buchhandlung", notGerman: "die Bibliothek", instead: "la bibliothèque" },
  { french: "le collège", means: "die Mittelschule", notGerman: "der Kollege", instead: "le/la collègue" },
  { french: "la cave", means: "der Keller", notGerman: "die Höhle", instead: "la grotte" },
  { french: "le car", means: "der Reisebus", notGerman: "das Auto", instead: "la voiture" },
  { french: "le tableau", means: "das Bild, die Tafel", notGerman: "das Tablett", instead: "le plateau" },
  { french: "la marmelade", means: "das Kompott", notGerman: "die Marmelade", instead: "la confiture" },
  { french: "sale", means: "schmutzig", notGerman: "der Sale (Ausverkauf)", instead: "les soldes" },
  { french: "rester", means: "bleiben", notGerman: "rasten", instead: "se reposer" },
];

export const IDIOMS: { french: string; german: string; literal?: string }[] = [
  { french: "Ça marche !", german: "Geht klar!" },
  { french: "Pas de souci.", german: "Kein Problem." },
  { french: "Ça te dit ?", german: "Hast du Lust darauf?" },
  { french: "Ce n'est pas grave.", german: "Nicht schlimm." },
  { french: "Je n'en sais rien.", german: "Keine Ahnung." },
  { french: "avoir le cafard", german: "niedergeschlagen sein", literal: "die Kakerlake haben" },
  { french: "poser un lapin à quelqu'un", german: "jemanden versetzen", literal: "jemandem ein Kaninchen hinstellen" },
  { french: "coûter les yeux de la tête", german: "sündhaft teuer sein", literal: "die Augen aus dem Kopf kosten" },
  { french: "Il pleut des cordes.", german: "Es regnet in Strömen.", literal: "Es regnet Seile." },
];

export const CHEAT_SHEET: { title: string; rows: string[] }[] = [
  {
    title: "Artikel",
    rows: [
      "bestimmt: le (m), la (f), l' (vor Vokal/h), les (Mehrzahl)",
      "unbestimmt: un (m), une (f), des (Mehrzahl)",
      "Teilungsartikel: du (m), de la (f), de l' (vor Vokal), des",
      "nach Verneinung nur de/d': je ne bois pas de café",
    ],
  },
  {
    title: "Geschlecht: Merkregeln",
    rows: [
      "meist weiblich: -tion, -sion, -té, -ette, -ure (la nation, la liberté, la voiture)",
      "meist männlich: -age, -ment, -eau, -isme (le fromage, le moment, le gâteau)",
      "Ausnahmen merken: la plage, la page, l'image (f), l'eau (f), la peau",
    ],
  },
  {
    title: "Verneinung",
    rows: ["ne … pas: nicht", "ne … jamais: nie", "ne … plus: nicht mehr", "ne … rien: nichts", "Im Gespräch fällt ne oft weg: je sais pas"],
  },
  {
    title: "Fragen stellen",
    rows: [
      "Satzmelodie: Tu viens ?",
      "est-ce que: Est-ce que tu viens ?",
      "Umstellung (höflich): Viens-tu ? / Où habitez-vous ?",
    ],
  },
  {
    title: "Vergangenheit und Zukunft",
    rows: [
      "passé composé: avoir + Partizip (j'ai mangé)",
      "mit être: Bewegung und Zustandswechsel, z. B. aller, venir, partir, arriver, rester, tomber, naître, mourir, sowie alle reflexiven Verben",
      "bei être passt sich das Partizip an: elle est allée",
      "futur proche: aller + Infinitiv (je vais manger)",
    ],
  },
];
