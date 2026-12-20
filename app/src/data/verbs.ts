export const PRONOUNS = ["je", "tu", "il/elle", "nous", "vous", "ils/elles"] as const;

export type Verb = {
  infinitive: string;
  german: string;
  irregular: boolean;
  /** Präsens in der Reihenfolge von PRONOUNS */
  present: [string, string, string, string, string, string];
  /** passé composé, 1. Person Singular */
  passeCompose: string;
};

export const VERBS: Verb[] = [
  { infinitive: "être", german: "sein", irregular: true, present: ["suis", "es", "est", "sommes", "êtes", "sont"], passeCompose: "j'ai été" },
  { infinitive: "avoir", german: "haben", irregular: true, present: ["ai", "as", "a", "avons", "avez", "ont"], passeCompose: "j'ai eu" },
  { infinitive: "aller", german: "gehen, fahren", irregular: true, present: ["vais", "vas", "va", "allons", "allez", "vont"], passeCompose: "je suis allé(e)" },
  { infinitive: "faire", german: "machen, tun", irregular: true, present: ["fais", "fais", "fait", "faisons", "faites", "font"], passeCompose: "j'ai fait" },
  { infinitive: "prendre", german: "nehmen", irregular: true, present: ["prends", "prends", "prend", "prenons", "prenez", "prennent"], passeCompose: "j'ai pris" },
  { infinitive: "pouvoir", german: "können", irregular: true, present: ["peux", "peux", "peut", "pouvons", "pouvez", "peuvent"], passeCompose: "j'ai pu" },
  { infinitive: "vouloir", german: "wollen", irregular: true, present: ["veux", "veux", "veut", "voulons", "voulez", "veulent"], passeCompose: "j'ai voulu" },
  { infinitive: "devoir", german: "müssen", irregular: true, present: ["dois", "dois", "doit", "devons", "devez", "doivent"], passeCompose: "j'ai dû" },
  { infinitive: "venir", german: "kommen", irregular: true, present: ["viens", "viens", "vient", "venons", "venez", "viennent"], passeCompose: "je suis venu(e)" },
  { infinitive: "voir", german: "sehen", irregular: true, present: ["vois", "vois", "voit", "voyons", "voyez", "voient"], passeCompose: "j'ai vu" },
  { infinitive: "savoir", german: "wissen", irregular: true, present: ["sais", "sais", "sait", "savons", "savez", "savent"], passeCompose: "j'ai su" },
  { infinitive: "dire", german: "sagen", irregular: true, present: ["dis", "dis", "dit", "disons", "dites", "disent"], passeCompose: "j'ai dit" },
  { infinitive: "mettre", german: "legen, setzen", irregular: true, present: ["mets", "mets", "met", "mettons", "mettez", "mettent"], passeCompose: "j'ai mis" },
  { infinitive: "partir", german: "abfahren, gehen", irregular: true, present: ["pars", "pars", "part", "partons", "partez", "partent"], passeCompose: "je suis parti(e)" },
  { infinitive: "boire", german: "trinken", irregular: true, present: ["bois", "bois", "boit", "buvons", "buvez", "boivent"], passeCompose: "j'ai bu" },
  { infinitive: "parler", german: "sprechen", irregular: false, present: ["parle", "parles", "parle", "parlons", "parlez", "parlent"], passeCompose: "j'ai parlé" },
  { infinitive: "aimer", german: "mögen, lieben", irregular: false, present: ["aime", "aimes", "aime", "aimons", "aimez", "aiment"], passeCompose: "j'ai aimé" },
  { infinitive: "habiter", german: "wohnen", irregular: false, present: ["habite", "habites", "habite", "habitons", "habitez", "habitent"], passeCompose: "j'ai habité" },
  { infinitive: "travailler", german: "arbeiten", irregular: false, present: ["travaille", "travailles", "travaille", "travaillons", "travaillez", "travaillent"], passeCompose: "j'ai travaillé" },
  { infinitive: "finir", german: "beenden", irregular: false, present: ["finis", "finis", "finit", "finissons", "finissez", "finissent"], passeCompose: "j'ai fini" },
  { infinitive: "attendre", german: "warten", irregular: false, present: ["attends", "attends", "attend", "attendons", "attendez", "attendent"], passeCompose: "j'ai attendu" },
];

/** „je“ wird vor Vokal oder stummem h zu „j'“. */
export function withPronoun(pronounIndex: number, form: string): string {
  const pronoun = PRONOUNS[pronounIndex];
  if (pronounIndex === 0 && /^[aeiouéèêh]/i.test(form)) return `j'${form}`;
  return `${pronoun} ${form}`;
}
