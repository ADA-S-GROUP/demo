// Emporter des lignes : les copier pour un tableur, ou les enregistrer en CSV.
import { csv } from '../base.js';
import { coche } from '../dessin.js';

export const copier = async (bouton, texte) => {
  const avant = bouton.innerHTML;
  try { await navigator.clipboard.writeText(texte); bouton.innerHTML = `${coche}Copié`; } catch { bouton.textContent = 'Copie refusée par le navigateur'; }
  setTimeout(() => { bouton.innerHTML = avant; }, 2200);
};
export const copierLignes = (bouton, lignes) => copier(bouton, csv(lignes).replaceAll(';', '\t'));
export const libre = () => { try { return self === top; } catch { return false; } }; // dans un cadre, le navigateur bloque les téléchargements
export function telecharger(nom, lignes) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([`\uFEFF${csv(lignes)}`], { type: 'text/csv' }));
  a.download = nom; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
