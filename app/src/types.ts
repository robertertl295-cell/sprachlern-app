/** Ein Lückentext, wie der Server ihn liefert. Jede Lücke im Text ist "___". */
export type Cloze = {
  title: string;
  situation: string;
  lines: { speaker: string; text: string }[];
  answers: string[];
  distractors: string[];
  tip: string;
};

/** Ein Wörterbucheintrag, wie der Server ihn liefert. */
export type DictionaryEntry = {
  query: string;
  french: string;
  german: string;
  wordType: string;
  gender: "m" | "f" | "";
  pronunciation: string;
  examples: { french: string; german: string }[];
  present: { pronoun: string; form: string }[];
  pastParticiple: string;
  wordFamily: { french: string; german: string }[];
  note: string;
};
