// Exercices de Lumio Trail : fiches du livre (reformulées), force kettlebell (études) et mobilité.
// anim = id d'animation (public/anims/<id>.mp4, sinon dessin en direct depuis src/anim/library.js).

export const STRENGTH_LEVELS = ['Débutant', 'Avancé', 'Expert'];

export const CATEGORIES = [
  { id: 'livre', label: 'Renfo du livre' },
  { id: 'force', label: 'Force kettlebell' },
  { id: 'mobilite', label: 'Mobilité' },
  { id: 'seances', label: 'Séances spéciales' },
];

export const EXERCISES = {
  // ——— Fiches renfo du livre ———
  // Règle de l'appli : pendant un passage, la position ne change jamais du début à la fin (un exercice = une position).
  R1: { levels: ['3 × 30 s par jambe, bras le long du corps', '3 × 45 s par jambe, bras tendus devant', '3 × 45 s par jambe, bras tendus devant, sur coussin instable'],
    levelAnims: ['uniBras', 'uniDevant', 'uniDevant'],
    cat: 'livre', nom: 'Équilibre sur un pied', anim: 'uniBras', zone: 1, niveaux: 'Initié, Expert', rest: 20,
    but: 'Proprioception des chevilles et des hanches, prévention des entorses.',
    explication: 'Tu restes sur UN pied pendant tout le passage, dans la même position du début à la fin : genou de l’autre jambe levé, cuisse à l’horizontale. C’est ta cheville qui corrige les petits déséquilibres. Le niveau monte en tenant plus longtemps, bras devant, puis sur un coussin instable.',
    dose: '3 passages par jambe',
    consignes: [
      'Debout sur un pied, genou de l’autre jambe levé devant toi, cuisse à l’horizontale.',
      'Buste droit, regard fixe sur un point devant toi.',
      'Garde exactement la même position jusqu’au bip, puis change de pied.',
    ],
    erreurs: ['Poser le pied levé dès que ça bouge : rattrape-toi avec la cheville, pas avec l’autre pied.', 'Laisser tomber la cuisse : garde-la à l’horizontale tout le passage.', 'Bloquer la respiration.'],
    plusDur: ['Bras tendus devant', 'Sur une surface instable (coussin, mousse)', 'Tenir un ballon lesté (< 3 kg)'],
    kettlebell: { nom: 'Soulevé de terre sur une jambe', anim: 'rdl1', dose: '3 × 8 par jambe, KB légère' },
  },
  R2: { levels: ['3 × 30 s', '4 × 45 s', '5 × 1 min'],
    cat: 'livre', nom: 'Planche ventrale', anim: 'plancheCoudes', zone: 2, niveaux: 'Initié, Expert', rest: 'effort',
    but: 'Gainage du tronc pour transmettre la force et protéger le dos.',
    explication: 'Planche sur les avant-bras, tenue immobile du début à la fin. Le livre : récupération égale au temps d’effort.',
    dose: '3-5 × 30 s à 1 min, récup = temps d’effort',
    consignes: ['Sur les avant-bras, coudes sous les épaules, pieds largeur de hanches.', 'Serre fessiers, abdos et cuisses : corps aligné des talons à la tête.', 'Respire calmement, ne creuse pas le dos et ne monte pas les fesses.'],
    plusDur: ['Plus long (jusqu’à 1 min 30)', 'Pieds serrés', 'Pieds sur une marche'],
    kettlebell: { nom: 'Planche avec passage de la KB', anim: 'pullthrough', dose: '3 × 10' },
  },
  R3: { levels: ['Latérale 3 × 20 s par côté + pont 3 × 20 s', 'Latérale 4 × 35 s par côté + pont 4 × 30 s', 'Latérale 5 × 45 s par côté + pont 5 × 45 s'],
    cat: 'livre', nom: 'Planches latérale et dorsale', anim: 'lateraleFixe', anims: [['lateraleFixe', 'Planche latérale'], ['pontTenu', 'Planche dorsale (pont)']], blockAnims: [[/lat/i, 'lateraleFixe'], [/pont/i, 'pontTenu']],
    blockCues: [[/lat/i, 'Sur le coude, coude sous l’épaule, corps aligné, bassin haut. Ne bouge plus jusqu’au bip.'], [/pont/i, 'Sur le dos, épaules au sol : bassin en haut, aligné avec les cuisses, fessiers serrés. Tiens sans redescendre.']],
    zone: 2, niveaux: 'Initié, Expert', rest: 'effort', blockRest: 45,
    but: 'Gainage latéral (moyen fessier) et chaîne arrière.',
    explication: 'Deux gainages à la suite : d’abord toutes les séries de planche latérale (un côté puis l’autre), puis toutes les séries de pont. Chaque passage est une tenue immobile. Récup égale au temps d’effort, comme le livre.',
    dose: 'Latérale 15-45 s par côté × 3-5 ; pont 15 s-1 min × 3-5',
    consignes: ['Latérale : sur le coude, corps aligné, bassin haut, immobile.', 'Pont : sur le dos, bassin poussé dans l’alignement des cuisses, épaules au sol, immobile.'],
    plusDur: ['Latérale jambe du dessus levée', 'Pont sur une jambe', 'Pont pieds sur un tabouret'],
    kettlebell: { nom: 'Marche valise (suitcase carry)', anim: 'suitcase', dose: '4 × 30 m par côté' },
  },
  R4: { levels: ['3 × 6 squat jumps, réception douce', '3 × 8 CMJ + 3 × 6 squat jumps', '4 × 8 CMJ + 3 × 6 squat jumps lestés'], rest: 60, blockRest: 90,
    blockCues: [[/cmj/i, 'CMJ : descends vite à 90°, pousse aussitôt, saute haut, réception souple. 2-4 s entre les sauts.'], [/squat jump/i, 'Squat jump : chaise à 90°, tiens 2 s immobile, saute sans redescendre avant.']],
    cat: 'livre', nom: 'Squat jump et CMJ', anim: 'cmj', anims: [['cmj', 'CMJ (avec élan)'], ['squatJump', 'Squat jump (sans élan)']], blockAnims: [[/cmj/i, 'cmj'], [/squat jump/i, 'squatJump']], zone: 3, niveaux: 'Expert, Performer',
    but: 'Explosivité et gainage en mouvement : rendre la foulée plus « élastique » en montée et en relance.',
    explication: 'CMJ = « counter movement jump », le saut avec contre-mouvement : c’est le saut vertical naturel, celui que tu fais pour toucher un panier de basket. Tu fléchis vite les jambes (le contre-mouvement) puis tu pousses aussitôt : les muscles et les tendons emmagasinent de l’énergie pendant la descente et la rendent au saut, comme un ressort. Le squat jump, c’est l’inverse : tu pars immobile en position basse, sans élan, donc seule la force des cuisses te fait décoller. Les deux ensemble travaillent la puissance et la raideur utile des tendons, qui rendent la foulée plus économique.',
    dose: '3 × 6-10 sauts, 2-4 s entre les sauts',
    consignes: [
      'CMJ, départ debout, pieds largeur de hanches, bras le long du corps.',
      'Descends VITE jusqu’à environ 90° de genoux (cuisses presque parallèles au sol), en lançant les bras vers l’arrière.',
      'Sans marquer de pause en bas, pousse fort dans le sol et lance les bras vers le haut : saute le plus haut possible, corps gainé et droit.',
      'Atterris sur l’avant du pied, genoux souples et alignés avec les pieds, sans bruit. Remets-toi debout, souffle 2-4 s, recommence.',
      'Squat jump : descends en position chaise (90°), tiens 2 s immobile, puis saute sans redescendre avant. Redescends lentement.',
    ],
    erreurs: ['Genoux qui rentrent vers l’intérieur à la réception.', 'Pause en bas sur le CMJ (ça devient un squat jump).', 'Réception talons et jambes tendues : bruyant et traumatisant.', 'Enchaîner les sauts sans récupérer : on veut de la qualité, pas de la fatigue.'],
    plusDur: ['Sauter sur des marches de hauteurs variées', 'Tenir une charge ou un sac lesté'],
    kettlebell: { nom: 'Swing kettlebell', anim: 'swing', dose: '3 × 15' },
  },
  R5: { levels: ['3 × 20 m de foulées bondissantes', '6 × 25 m + 2 × 5 sauts entre bancs', '8 × 30 m + 4 × 8 sauts entre bancs écartés'], rest: { dist: 45, other: 180 }, blockRest: 180,
    blockCues: [[/\d+\s*m\b|foulée/i, 'Grandes foulées, genou haut vers l’avant, rasant le sol. Retour en marchant.'], [/saut/i, 'Entre 2 bancs : sauts pieds joints, appuis rapides et silencieux.']],
    cat: 'livre', nom: 'Foulées bondissantes et sauts en contrebas', anim: 'bounding', anims: [['bounding', 'Foulées bondissantes'], ['squatJump', 'Sauts']], blockAnims: [[/\d+\s*m\b|foulée/i, 'bounding'], [/saut/i, 'squatJump']], zone: 3, niveaux: 'Performer',
    but: 'Pliométrie : améliore l’économie de course (surtout aux allures trail).',
    dose: '4-8 passages de 20-30 m ; 2-4 séries de 4-8 allers-retours entre 2 bancs',
    consignes: ['Grandes foulées, genou haut vers l’avant, rasant le sol, retour en marchant.', 'Entre 2 bancs à ~1 m : sauts pieds joints, appuis rapides et silencieux.', '3 min de footing entre les séries de sauts (le livre : 3-5 min).'],
    plusDur: ['Avec corde à sauter', 'Écarter les bancs', 'Petit lest'],
  },
  R6: { levels: ['2 min (1 atelier)', '2 × 4 min (2 ateliers)', '3 × 4 min (3 ateliers), sac lesté 3-5 kg'],
    cat: 'livre', nom: 'Tabata Trail (20 s / 10 s)', anim: 'stepUp', zone: 4, niveaux: 'Expert, Performer', tabata: true, blockRest: 150,
    ateliers: [['Tractus fit', 'stepUp', 'Un pied sur la marche, monte le genou opposé à l’horizontale. Pendant les 20 s, même jambe sur la marche ; change de jambe pendant les 10 s de récup.'], ['Sursaut jump squat', 'squatJump', 'Demi-squat, petit saut gainé, retour en demi-squat.'], ['Jump fit', 'stepUp', 'Change de pied sur la marche en impulsion, rythme régulier.']],
    but: 'Résistance musculaire spécifique des montées.',
    dose: 'Séquences de 2 ou 4 min (20 s effort / 10 s récup)',
    consignes: [
      'Tractus fit : un pied sur une marche haute, monter le genou opposé à l’horizontale (15-20 en 20 s).',
      'Sursaut jump squat : demi-squat, petit saut gainé, retour (15-20 en 20 s).',
      'Jump fit : changer de pied sur la marche en impulsion (18-22 en 20 s).',
    ],
    explication: 'Chaque atelier = un seul exercice, répété en 20 s d’effort / 10 s de récup jusqu’à la fin de la séquence. On change d’exercice seulement à l’atelier suivant, après 2 min 30 de récup (le livre : 2-5 min).',
    plusDur: ['Ajouter un saut en fin d’extension', 'Sac lesté de 3-5 kg'],
    kettlebell: { nom: 'Step-up avec KB en goblet', anim: 'stepUp', dose: '3 × 10 par jambe' },
  },

  // ——— Force kettlebell (ajout basé sur les études) ———
  goblet: { levels: ['3 × 10 KB légère', '4 × 8 KB moyenne', '5 × 5 KB lourde, descente lente 3 s'], cat: 'force', nom: 'Goblet squat', anim: 'goblet', dose: '4 × 6-8 lourd', consignes: ['KB contre la poitrine, pieds largeur d’épaules.', 'Descendre hanches sous les genoux, dos droit.', 'Remonter fort en poussant le sol.'] },
  deadlift: { levels: ['3 × 10', '4 × 8', '5 × 5 lourd'], cat: 'force', nom: 'Soulevé de terre KB', anim: 'deadlift', dose: '4 × 6-8 lourd', consignes: ['KB entre les pieds, charnière de hanche.', 'Dos plat, pousser le sol, serrer les fessiers en haut.'] },
  rdl1: { levels: ['3 × 6 par jambe, KB légère', '3 × 8 par jambe', '4 × 8 par jambe, KB lourde'], cat: 'force', nom: 'Soulevé de terre une jambe', anim: 'rdl1', dose: '3 × 6-8 par jambe', consignes: ['KB dans la main opposée à la jambe d’appui.', 'Bascule du buste, jambe arrière tendue, bassin de face.'] },
  fente: { levels: ['3 × 8 par jambe sans charge', '3 × 8 par jambe avec KB', '4 × 10 par jambe, KB lourde'], cat: 'force', nom: 'Fente arrière KB', anim: 'fente', dose: '3 × 8 par jambe', consignes: ['Grand pas en arrière, genou arrière proche du sol.', 'Genou avant au-dessus du pied, remonter en poussant le talon.'] },
  stepUpKB: { levels: ['3 × 8 par jambe sans charge', '3 × 8 par jambe avec KB', '4 × 10 par jambe, banc haut'], cat: 'force', nom: 'Step-up chargé', anim: 'stepUpKB', dose: '3 × 8 par jambe', consignes: ['Marche ou banc à hauteur de genou.', 'Monter sans pousser avec la jambe du bas, redescendre lentement.'] },
  swing: { levels: ['3 × 12', '4 × 15', '5 × 20'], cat: 'force', nom: 'Swing', anim: 'swing', dose: '4 × 15', consignes: ['Mouvement de hanche, pas de squat.', 'Bras relâchés, la KB monte à hauteur de poitrine grâce aux fessiers.'] },
  suitcase: { levels: ['3 × 20 m par côté', '4 × 30 m par côté', '5 × 40 m par côté, KB lourde'], cat: 'force', nom: 'Marche valise', anim: 'suitcase', dose: '4 × 30 m par côté', consignes: ['KB d’un seul côté, rester droit sans pencher.'] },
  mollets: { levels: ['3 × 15 deux jambes', '3 × 12 une jambe', '4 × 15 une jambe avec KB, descente 3 s'], cat: 'force', nom: 'Montées sur pointes', anim: 'mollets', dose: '3 × 15 (une jambe si facile)', consignes: ['Monter haut, descendre lentement (3 s).', 'Tenir une KB pour charger.'] },

  // Haut du corps (bloc muscu kettlebell)
  press: { levels: ['3 × 8 par bras, KB légère', '4 × 8 par bras', '4 × 6 par bras, KB lourde'], cat: 'force', nom: 'Développé épaule KB', anim: 'press', dose: '4 × 8 par bras', rest: 60, consignes: ['KB en position rack contre l’épaule, coude sous la KB.', 'Fessiers et abdos serrés, pousse la KB à la verticale sans cambrer.', 'Redescends lentement en rack.'] },
  rowing: { levels: ['3 × 10 par bras', '4 × 10 par bras', '4 × 8 par bras, KB lourde'], cat: 'force', nom: 'Rowing KB un bras', anim: 'rowing', dose: '4 × 10 par bras', rest: 60, consignes: ['Main libre sur un banc ou le genou, dos plat.', 'Tire la KB vers la hanche, coude près du corps.', 'Redescends en contrôlant, sans tourner le buste.'] },
  pompes: { levels: ['3 × 8 (mains surélevées si besoin)', '4 × 10', '4 × 15'], cat: 'force', nom: 'Pompes', anim: 'pompes', dose: '4 × 10', rest: 60, consignes: ['Mains sous les épaules, corps gainé des talons à la tête.', 'Descends la poitrine près du sol, coudes à 45°.', 'Pousse fort sans casser le gainage.'] },
  // ——— Mobilité ———
  chevilles: { levels: ['2 × 10 par côté', '2 × 12 par côté', '3 × 15 par côté'], cat: 'mobilite', nom: 'Mobilité de cheville', anim: 'chevilles', dose: '2 × 10 par côté', consignes: ['Face au mur, genou vers le mur sans décoller le talon.', 'Reculer le pied quand c’est facile.'] },
  tibias: { levels: ['2 × 15', '2 × 20', '3 × 25'], cat: 'mobilite', nom: 'Relevés de pointes', anim: 'tibias', dose: '2 × 20', consignes: ['Dos au mur, relever les pointes de pied, redescendre lentement.', 'Protège les tibias (périostite).'] },
  etMollets: { levels: ['2 × 30 s', '2 × 30 s', '3 × 40 s'], cat: 'mobilite', nom: 'Étirement mollets', anim: 'etMollets', dose: '2 × 30 s par jambe', consignes: ['Mains au mur, jambe arrière tendue, talon au sol.', 'Puis genou fléchi pour le soléaire.'] },
  etHanches: { levels: ['2 × 30 s', '2 × 40 s', '3 × 45 s'], cat: 'mobilite', nom: 'Fléchisseurs de hanche', anim: 'etHanches', dose: '2 × 30 s par côté', consignes: ['Fente basse, genou arrière au sol.', 'Avancer le bassin, serrer le fessier arrière.'] },
  etDos: { levels: ['2 × 30 s', '2 × 40 s', '3 × 45 s'], cat: 'mobilite', nom: 'Dos et épaules', anim: 'etDos', dose: '2 × 30 s', consignes: ['À genoux, fesses vers les talons, bras loin devant.', 'Respirer dans le dos.'] },
  deadbug: { levels: ['2 × 6 par côté', '3 × 8 par côté', '3 × 10 par côté, élastique ou KB légère'], cat: 'mobilite', nom: 'Dead bug', anim: 'deadbugAir', dose: '2 × 8 par côté', consignes: ['Dos plaqué au sol, tendre bras et jambe opposés lentement.'] },

  // ——— Séances spéciales du livre ———
  I2: { cat: 'seances', nom: 'Myo Cross Max', anim: 'chaise', dose: '2 séries de 4-10 côtes', consignes: ['Côte ou escaliers de 15-30 %, un mur ou un arbre en bas.', 'Monter très vite 30 s à 1 min, redescendre en trottinant.', 'En bas : chaise contre le mur aussi longtemps que la montée.', '3 min entre les séries.'] },
  I3: { cat: 'seances', nom: 'Jerk en côte', anim: 'squatJump', dose: 'Jerk 9 / 12 / 15 selon le niveau', consignes: ['Côte de ~150 m (40 s de montée), pente 5-10 %.', 'Monter à ~95 % en restant lucide, redescendre aussitôt.', 'Récup de plus en plus courte entre les blocs de côtes.', 'Noter son chrono pour suivre ses progrès.'] },
  I5: { cat: 'seances', nom: 'Jerk en nature', anim: null, dose: '20-40 min d’efforts ≤ 1 min', consignes: ['Plat, sur herbe ou sentier.', 'Effort à 90-95 %, récup active de même durée assez rapide.', 'Bien doser dès le début.'] },
  I7: { cat: 'seances', nom: 'Côtes longues (ups and downs)', anim: 'stepUp', dose: 'Voir le plan', consignes: ['Côte de 1-3 km, 10-15 % de moyenne, pas trop technique.', 'Monter souplement, petits pas si ça grimpe, 2e moitié plus rapide.', 'Pas « à bloc » : on doit pouvoir courir tout du long.', 'Redescendre facilement en récupérant.'] },
};

// Séance « force » ajoutée aux jours de renfo (études : charges lourdes + pliométrie).
export const FORCE_SESSION = ['goblet', 'rdl1', 'fente', 'swing', 'mollets'];
// Bloc « muscu kettlebell » : deux séances complètes en alternance (A jambes + tirage, B fente + poussée), gainage du livre en fin.
export const KB_FOCUS = {
  A: { title: 'Muscu kettlebell A', kb: ['goblet', 'rowing', 'rdl1', 'press', 'swing'], noKb: ['fente', 'pompes', 'stepUpKB', 'mollets'], fiches: ['R2'] },
  B: { title: 'Muscu kettlebell B', kb: ['fente', 'pompes', 'deadlift', 'rowing', 'suitcase', 'mollets'], noKb: ['fente', 'pompes', 'stepUpKB', 'mollets'], fiches: ['R3'] },
};
export const MOBILITE_SESSION = ['chevilles', 'tibias', 'etMollets', 'etHanches', 'etDos'];

// Exercices conseillés par zone de blessure (renfo doux + mobilité, sans douleur).
export const INJURY_EXERCISES = {
  cheville: ['R1', 'chevilles', 'mollets', 'tibias'],
  achille: ['mollets', 'etMollets', 'R2'],
  mollet: ['mollets', 'etMollets', 'R2', 'R3'],
  tibia: ['tibias', 'mollets', 'R2', 'R3'],
  genou: ['R3', 'R1', 'etHanches', 'deadbug'],
  ischio: ['R3', 'deadbug', 'R2'],
  hanche: ['R3', 'etHanches', 'R1', 'deadbug'],
  dos: ['R2', 'deadbug', 'etDos', 'R3'],
  pied: ['R1', 'mollets', 'chevilles'],
  autre: ['R2', 'R3', 'deadbug'],
};
