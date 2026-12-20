const UNITS = [
  "zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf",
  "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize",
];
const TENS: Record<number, string> = { 2: "vingt", 3: "trente", 4: "quarante", 5: "cinquante", 6: "soixante" };

function below100(n: number): string {
  if (n < 17) return UNITS[n];
  if (n < 20) return `dix-${UNITS[n - 10]}`;
  if (n < 70) {
    const tens = TENS[Math.floor(n / 10)];
    const unit = n % 10;
    if (unit === 0) return tens;
    if (unit === 1) return `${tens} et un`;
    return `${tens}-${UNITS[unit]}`;
  }
  if (n < 80) return n === 71 ? "soixante et onze" : `soixante-${below100(n - 60)}`;
  if (n === 80) return "quatre-vingts";
  return `quatre-vingt-${below100(n - 80)}`;
}

/** Zahl von 0 bis 1000 als französisches Wort (traditionelle Schreibweise). */
export function frenchNumber(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n > 1000) throw new RangeError("Zahl außerhalb von 0 bis 1000");
  if (n === 1000) return "mille";
  const hundreds = Math.floor(n / 100);
  const rest = n % 100;
  if (hundreds === 0) return below100(rest);
  const head = hundreds === 1 ? "cent" : `${UNITS[hundreds]} cent${rest === 0 ? "s" : ""}`;
  return rest === 0 ? head : `${head} ${below100(rest)}`;
}

/** Offizielle Uhrzeit (24 Stunden), z. B. 14:30 → „Il est quatorze heures trente.“ Minuten in Fünferschritten. */
export function frenchTime(hour: number, minute: number): string {
  const h = frenchNumber(hour).replace(/un$/, "une");
  const unit = hour === 1 ? "heure" : "heures";
  const m = minute === 0 ? "" : ` ${frenchNumber(minute)}`;
  return `Il est ${hour === 0 ? "minuit" : `${h} ${unit}`}${m}.`;
}
