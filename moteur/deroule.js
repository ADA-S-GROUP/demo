// Le déroulé : une suite d'attentes que l'on peut accélérer (« Tout afficher ») ou annuler (nouvelle demande).
export class Annule extends Error {}

export function creerDeroule() {
  let tour = 0;
  let presse = false;
  let reveils = new Set();
  const immobile = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const reveiller = () => { for (const r of [...reveils]) r(); };

  return {
    // Annule ce qui est en cours et rend la fonction d'attente du nouveau tour.
    demarrer() {
      const moi = ++tour;
      presse = immobile();
      reveiller();
      return async (ms) => {
        if (moi !== tour) throw new Annule();
        if (!presse) {
          await new Promise((ok) => {
            const fin = () => { clearTimeout(h); reveils.delete(fin); ok(); };
            const h = setTimeout(fin, ms);
            reveils.add(fin);
          });
        }
        if (moi !== tour) throw new Annule();
      };
    },
    accelerer() { presse = true; reveiller(); },
    annuler() { tour++; reveiller(); },
  };
}
