import type { Calibration } from "#corpus/question-bank/calibration";

const calibration: Calibration = {
  b: [
    {
      grade: "good",
      id: "fsp2-b-one-solution-complete",
      marks: [
        {
          criterion: 1,
          met: true,
          reason:
            "Definitionsbereich x > 1, quadratische Gleichung und Fall k = -8 mit x = 3 > 1 richtig.",
        },
        {
          criterion: 2,
          met: true,
          reason:
            "Grenze k >= -4 einschließlich k = -4 über x1 <= 1 < x2 richtig begründet.",
        },
      ],
      text: "Definitionsbereich: x - 1 > 0, also x > 1, und 4x + k > 0. Auf x > 1 ist 2 ln(x - 1) = ln((x - 1)^2), also 4x + k = (x - 1)^2 = x^2 - 2x + 1, damit x^2 - 6x + 1 - k = 0. Weil (x - 1)^2 > 0 für x > 1, ist 4x + k > 0 für jede solche Lösung automatisch erfüllt.\nLösungen der quadratischen Gleichung: x = 3 +- Wurzel(8 + k).\nFall 1 (doppelte Lösung): 8 + k = 0 => k = -8, liefert x = 3 > 1, also genau eine Lösung.\nFall 2 (zwei reelle Wurzeln, aber nur eine > 1): Für k > -8 ist x2 = 3 + Wurzel(8 + k) > 3 > 1 immer gültig. x1 = 3 - Wurzel(8 + k) liegt genau dann nicht im Definitionsbereich, wenn 3 - Wurzel(8 + k) <= 1 <=> Wurzel(8 + k) >= 2 <=> 8 + k >= 4 <=> k >= -4.\nZusammen: k = -8 oder k >= -4.",
    },
    {
      grade: "partial",
      id: "fsp2-b-one-solution-sign-slip",
      marks: [
        {
          criterion: 1,
          met: false,
          reason:
            "Vorzeichenfehler bei k in der quadratischen Gleichung, richtig wäre 1 - k statt 1 + k.",
        },
        {
          criterion: 2,
          met: true,
          reason:
            "Der Bereich k <= 4 mit ausgeschlossener kleinerer Wurzel ist richtig auf die eigene Gleichung angewendet, Folgefehler.",
        },
      ],
      text: "Definitionsbereich: x > 1 und 4x + k > 0. Aus ln(4x + k) = ln((x - 1)^2) mache ich x^2 - 2x + 1 = 4x - k, also x^2 - 6x + 1 + k = 0.\nWurzeln: x = 3 +- Wurzel(8 - k).\nGenau eine doppelte Wurzel gibt es für 8 - k = 0, also k = 8 mit x = 3 > 1.\nFür k < 8 ist x2 = 3 + Wurzel(8 - k) > 1 immer erlaubt, und x1 = 3 - Wurzel(8 - k) <= 1 gilt für Wurzel(8 - k) >= 2, also 8 - k >= 4 und k <= 4.\nErgebnis: k = 8 oder k <= 4.",
    },
    {
      grade: "wrong",
      id: "fsp2-b-one-solution-discriminant-only",
      marks: [
        {
          criterion: 1,
          met: false,
          reason:
            "Der Definitionsbereich x > 1 wird gar nicht geprüft, x = 3 > 1 fehlt.",
        },
        {
          criterion: 2,
          met: false,
          reason:
            "Der gesamte Bereich k >= -4 mit einer ungültigen Wurzel fehlt vollständig.",
        },
      ],
      text: "2 ln(x - 1) = ln((x - 1)^2), also (x - 1)^2 = 4x + k, das ist x^2 - 6x + 1 - k = 0.\nGenau eine Lösung gibt es, wenn die Diskriminante 0 ist: 36 - 4(1 - k) = 0, also 32 + 4k = 0 und k = -8.",
    },
  ],
};

export default calibration;
