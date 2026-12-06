// Aliments courants : valeurs pour 100 g (ou 100 ml), arrondies d'après la table Ciqual (Anses).
// [nom, kcal, protéines, glucides, lipides, portion (g), libellé de la portion, catégorie]
const RAW = [
  // Petit-déjeuner
  ['Flocons d’avoine', 370, 13, 60, 7, 40, '1 bol (40 g)', 'Petit-déj'],
  ['Muesli sans sucre ajouté', 360, 10, 60, 7, 50, '1 bol (50 g)', 'Petit-déj'],
  ['Céréales type corn flakes', 380, 7, 84, 1, 30, '1 bol (30 g)', 'Petit-déj'],
  ['Pain complet', 240, 9, 43, 3.5, 40, '1 tranche (40 g)', 'Petit-déj'],
  ['Baguette', 270, 9, 55, 1.5, 50, '1/5 de baguette', 'Petit-déj'],
  ['Pain de mie complet', 250, 9, 44, 4, 25, '1 tranche', 'Petit-déj'],
  ['Biscottes', 400, 11, 75, 6, 10, '1 biscotte', 'Petit-déj'],
  ['Confiture', 250, 0.5, 60, 0, 20, '1 c. à soupe', 'Petit-déj'],
  ['Miel', 320, 0.3, 80, 0, 20, '1 c. à soupe', 'Petit-déj'],
  ['Beurre', 745, 0.7, 0.6, 82, 10, '1 noisette (10 g)', 'Petit-déj'],
  ['Beurre de cacahuète', 600, 25, 15, 50, 15, '1 c. à soupe', 'Petit-déj'],
  ['Pâte à tartiner chocolat', 540, 6, 57, 31, 15, '1 c. à soupe', 'Petit-déj'],
  ['Croissant', 410, 8, 45, 21, 60, '1 croissant', 'Petit-déj'],
  ['Pain au chocolat', 420, 8, 45, 23, 65, '1 pain au chocolat', 'Petit-déj'],
  // Produits laitiers
  ['Lait demi-écrémé', 46, 3.3, 4.8, 1.6, 250, '1 bol / grand verre', 'Laitiers'],
  ['Boisson à l’avoine', 45, 1, 7, 1.5, 250, '1 bol / grand verre', 'Laitiers'],
  ['Yaourt nature', 60, 4.2, 5, 2.5, 125, '1 pot', 'Laitiers'],
  ['Yaourt aux fruits', 95, 3.5, 14, 2.5, 125, '1 pot', 'Laitiers'],
  ['Skyr nature', 63, 11, 4, 0.2, 150, '1 pot', 'Laitiers'],
  ['Fromage blanc 3 %', 75, 7.5, 4, 3, 100, '1 portion', 'Laitiers'],
  ['Fromage blanc 0 %', 47, 7.5, 4, 0.2, 100, '1 portion', 'Laitiers'],
  ['Emmental', 380, 28, 0.5, 29, 30, '1 portion (30 g)', 'Laitiers'],
  ['Comté', 410, 27, 0.5, 34, 30, '1 portion (30 g)', 'Laitiers'],
  ['Camembert', 270, 20, 0.5, 21, 30, '1 portion (30 g)', 'Laitiers'],
  ['Mozzarella', 250, 18, 1.5, 19, 60, '1/2 boule', 'Laitiers'],
  ['Feta', 265, 15, 1.5, 22, 30, '1 portion (30 g)', 'Laitiers'],
  // Viandes, poissons, œufs
  ['Œuf', 140, 12.5, 0.5, 10, 55, '1 œuf', 'Protéines'],
  ['Blanc de poulet cuit', 150, 31, 0, 2.5, 120, '1 filet', 'Protéines'],
  ['Escalope de dinde cuite', 140, 30, 0, 2, 120, '1 escalope', 'Protéines'],
  ['Steak haché 5 % cuit', 160, 26, 0, 6, 100, '1 steak', 'Protéines'],
  ['Steak haché 15 % cuit', 240, 23, 0, 16, 100, '1 steak', 'Protéines'],
  ['Rumsteak cuit', 170, 29, 0, 6, 120, '1 pièce', 'Protéines'],
  ['Filet mignon de porc cuit', 170, 30, 0, 5.5, 120, '1 portion', 'Protéines'],
  ['Jambon blanc', 115, 20, 1, 3.5, 40, '1 tranche', 'Protéines'],
  ['Saumon cuit', 200, 23, 0, 12, 120, '1 pavé', 'Protéines'],
  ['Cabillaud cuit', 95, 21, 0, 1, 130, '1 filet', 'Protéines'],
  ['Thon au naturel', 115, 26, 0, 1, 100, '1 petite boîte', 'Protéines'],
  ['Sardines à l’huile égouttées', 210, 24, 0, 13, 80, '1/2 boîte', 'Protéines'],
  ['Crevettes cuites', 100, 22, 0, 1.5, 100, '1 portion', 'Protéines'],
  ['Tofu nature', 125, 13, 2, 7.5, 100, '1 portion', 'Protéines'],
  // Féculents (poids cuit)
  ['Riz blanc cuit', 145, 2.8, 31, 0.5, 200, '1 assiette', 'Féculents'],
  ['Riz complet cuit', 140, 3, 29, 1, 200, '1 assiette', 'Féculents'],
  ['Pâtes cuites', 150, 5.5, 30, 0.9, 220, '1 assiette', 'Féculents'],
  ['Pâtes complètes cuites', 145, 6, 27, 1.2, 220, '1 assiette', 'Féculents'],
  ['Semoule cuite', 115, 4, 23, 0.5, 200, '1 assiette', 'Féculents'],
  ['Quinoa cuit', 120, 4.4, 21, 1.9, 180, '1 assiette', 'Féculents'],
  ['Pommes de terre cuites', 80, 2, 17, 0.1, 200, '2 moyennes', 'Féculents'],
  ['Patate douce cuite', 85, 1.6, 19, 0.1, 200, '1 portion', 'Féculents'],
  ['Frites', 300, 3.5, 37, 15, 150, '1 portion', 'Féculents'],
  ['Lentilles cuites', 115, 9, 17, 0.5, 200, '1 assiette', 'Féculents'],
  ['Pois chiches cuits', 140, 7.5, 18, 2.5, 150, '1 portion', 'Féculents'],
  ['Haricots rouges cuits', 115, 8, 15, 0.5, 150, '1 portion', 'Féculents'],
  ['Galette de riz', 380, 8, 80, 3, 9, '1 galette', 'Féculents'],
  // Légumes et fruits
  ['Légumes verts (mélange)', 25, 1.5, 3.5, 0.3, 200, '1 assiette', 'Légumes'],
  ['Haricots verts', 30, 1.8, 4, 0.2, 200, '1 assiette', 'Légumes'],
  ['Brocoli', 35, 2.8, 3.5, 0.4, 200, '1 assiette', 'Légumes'],
  ['Carottes', 35, 0.8, 7, 0.2, 150, '1 portion', 'Légumes'],
  ['Courgettes', 18, 1.3, 2, 0.3, 200, '1 assiette', 'Légumes'],
  ['Tomate', 20, 0.8, 3, 0.2, 120, '1 tomate', 'Légumes'],
  ['Salade verte', 15, 1.3, 1.5, 0.2, 80, '1 bol', 'Légumes'],
  ['Soupe de légumes', 35, 1, 5, 1, 300, '1 bol', 'Légumes'],
  ['Avocat', 205, 2, 2, 20, 70, '1/2 avocat', 'Légumes'],
  ['Banane', 90, 1.1, 21, 0.3, 120, '1 banane', 'Fruits'],
  ['Pomme', 55, 0.3, 12, 0.2, 150, '1 pomme', 'Fruits'],
  ['Orange', 47, 0.9, 9, 0.2, 150, '1 orange', 'Fruits'],
  ['Kiwi', 55, 1, 11, 0.5, 75, '1 kiwi', 'Fruits'],
  ['Fruits rouges', 45, 1, 8, 0.4, 125, '1 barquette', 'Fruits'],
  ['Compote sans sucre ajouté', 65, 0.3, 14, 0.2, 100, '1 gourde', 'Fruits'],
  ['Dattes', 300, 2.5, 70, 0.4, 8, '1 datte', 'Fruits'],
  ['Raisins secs', 300, 3, 68, 0.5, 30, '1 poignée', 'Fruits'],
  ['Jus d’orange', 45, 0.7, 10, 0.1, 200, '1 verre', 'Fruits'],
  // Matières grasses, oléagineux
  ['Huile d’olive', 900, 0, 0, 100, 10, '1 c. à soupe', 'Gras'],
  ['Amandes', 610, 25, 7, 52, 30, '1 poignée', 'Gras'],
  ['Noix', 700, 15, 7, 65, 30, '1 poignée', 'Gras'],
  ['Chocolat noir 70 %', 580, 8, 33, 42, 20, '2 carrés', 'Gras'],
  // Plats et snacks
  ['Pizza', 260, 11, 30, 10, 300, '1/2 pizza', 'Plats'],
  ['Burger', 250, 13, 25, 11, 220, '1 burger', 'Plats'],
  ['Sandwich jambon-beurre', 270, 12, 32, 10, 220, '1 sandwich', 'Plats'],
  ['Quiche lorraine', 280, 9, 18, 19, 150, '1 part', 'Plats'],
  ['Lasagnes', 150, 8, 13, 7, 300, '1 portion', 'Plats'],
  ['Couscous (plat complet)', 150, 8, 17, 5, 400, '1 assiette', 'Plats'],
  ['Biscuits secs', 450, 7, 72, 14, 20, '2 biscuits', 'Plats'],
  ['Chips', 540, 6, 50, 34, 30, '1 poignée', 'Plats'],
  ['Glace', 210, 3.5, 25, 11, 100, '2 boules', 'Plats'],
  ['Sucre', 400, 0, 100, 0, 5, '1 morceau', 'Plats'],
  // Sport
  ['Gel énergétique', 270, 0, 68, 0, 35, '1 gel', 'Sport'],
  ['Boisson d’effort', 32, 0, 8, 0, 500, '1 bidon (500 ml)', 'Sport'],
  ['Barre de céréales', 400, 6, 68, 11, 25, '1 barre', 'Sport'],
  ['Barre protéinée', 360, 33, 35, 10, 55, '1 barre', 'Sport'],
  ['Whey (poudre)', 380, 78, 7, 5, 30, '1 dose', 'Sport'],
  ['Pâtes de fruits', 320, 0.3, 79, 0.1, 20, '1 pâte', 'Sport'],
  // Boissons
  ['Café / thé sans sucre', 2, 0, 0, 0, 150, '1 tasse', 'Boissons'],
  ['Soda', 42, 0, 10.6, 0, 330, '1 canette', 'Boissons'],
  ['Bière', 43, 0.4, 3.5, 0, 250, '1 demi', 'Boissons'],
  ['Vin rouge', 85, 0, 2.6, 0, 125, '1 verre', 'Boissons'],
];

const slug = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

export const FOODS = RAW.map(([name, kcal, p, c, f, portion, portionLabel, cat]) => ({ id: slug(name), name, kcal, p, c, f, portion, portionLabel, cat }));
export const FOOD_CATS = [...new Set(FOODS.map((x) => x.cat))];

const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export function searchFoods(q, custom = []) {
  const all = [...custom, ...FOODS];
  const t = norm(q.trim());
  if (!t) return all;
  return all.filter((x) => norm(x.name).includes(t));
}

// Valeurs pour une quantité donnée (g)
export const macrosFor = (food, g) => {
  const k = g / 100;
  return { kcal: Math.round(food.kcal * k), p: +(food.p * k).toFixed(1), c: +(food.c * k).toFixed(1), f: +(food.f * k).toFixed(1) };
};
