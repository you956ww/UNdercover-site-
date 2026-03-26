/**
 * Banque de mots pour le jeu Undercover
 * Chaque thème contient des paires de mots similaires mais différents.
 * Le mot "citizen" est attribué aux civils, le mot "undercover" à l'infiltré.
 */

const wordBank = {
  animaux: [
    { citizen: "Chat", undercover: "Tigre" },
    { citizen: "Chien", undercover: "Loup" },
    { citizen: "Poule", undercover: "Dindon" },
    { citizen: "Cheval", undercover: "Âne" },
    { citizen: "Aigle", undercover: "Faucon" },
    { citizen: "Dauphin", undercover: "Requin" },
    { citizen: "Abeille", undercover: "Guêpe" },
    { citizen: "Papillon", undercover: "Libellule" },
    { citizen: "Tortue", undercover: "Escargot" },
    { citizen: "Crocodile", undercover: "Lézard" },
    { citizen: "Pingouin", undercover: "Manchot" },
    { citizen: "Cerf", undercover: "Chevreuil" },
    { citizen: "Grenouille", undercover: "Crapaud" },
    { citizen: "Souris", undercover: "Hamster" },
    { citizen: "Perroquet", undercover: "Toucan" },
    { citizen: "Singe", undercover: "Gorille" },
    { citizen: "Lapin", undercover: "Lièvre" },
    { citizen: "Mouton", undercover: "Chèvre" },
    { citizen: "Vache", undercover: "Bison" },
    { citizen: "Renard", undercover: "Coyote" },
    { citizen: "Ours", undercover: "Panda" },
    { citizen: "Cygne", undercover: "Canard" },
  ],

  cuisine: [
    { citizen: "Pizza", undercover: "Tarte flambée" },
    { citizen: "Croissant", undercover: "Pain au chocolat" },
    { citizen: "Spaghetti", undercover: "Nouilles" },
    { citizen: "Crêpe", undercover: "Gaufre" },
    { citizen: "Gâteau", undercover: "Tarte" },
    { citizen: "Soupe", undercover: "Bouillon" },
    { citizen: "Beurre", undercover: "Margarine" },
    { citizen: "Café", undercover: "Thé" },
    { citizen: "Jus d'orange", undercover: "Limonade" },
    { citizen: "Fromage", undercover: "Yaourt" },
    { citizen: "Chocolat", undercover: "Caramel" },
    { citizen: "Pain", undercover: "Brioche" },
    { citizen: "Steak", undercover: "Hamburger" },
    { citizen: "Salade", undercover: "Crudités" },
    { citizen: "Glace", undercover: "Sorbet" },
    { citizen: "Sushi", undercover: "Maki" },
    { citizen: "Frites", undercover: "Potatoes" },
    { citizen: "Raclette", undercover: "Fondue" },
    { citizen: "Bonbon", undercover: "Chewing-gum" },
    { citizen: "Confiture", undercover: "Miel" },
    { citizen: "Omelette", undercover: "Œuf au plat" },
    { citizen: "Riz", undercover: "Semoule" },
  ],

  sport: [
    { citizen: "Football", undercover: "Rugby" },
    { citizen: "Tennis", undercover: "Badminton" },
    { citizen: "Natation", undercover: "Plongée" },
    { citizen: "Basket", undercover: "Handball" },
    { citizen: "Ski", undercover: "Snowboard" },
    { citizen: "Vélo", undercover: "Trottinette" },
    { citizen: "Boxe", undercover: "Karaté" },
    { citizen: "Golf", undercover: "Croquet" },
    { citizen: "Surf", undercover: "Bodyboard" },
    { citizen: "Escalade", undercover: "Randonnée" },
    { citizen: "Yoga", undercover: "Pilates" },
    { citizen: "Danse", undercover: "Gymnastique" },
    { citizen: "Course à pied", undercover: "Marche rapide" },
    { citizen: "Hockey", undercover: "Curling" },
    { citizen: "Escrime", undercover: "Tir à l'arc" },
    { citizen: "Volleyball", undercover: "Beach-volley" },
    { citizen: "Judo", undercover: "Lutte" },
    { citizen: "Aviron", undercover: "Canoë" },
    { citizen: "Patinage", undercover: "Roller" },
    { citizen: "Ping-pong", undercover: "Squash" },
    { citizen: "Équitation", undercover: "Polo" },
  ],

  cinema: [
    { citizen: "Star Wars", undercover: "Star Trek" },
    { citizen: "Batman", undercover: "Spider-Man" },
    { citizen: "Harry Potter", undercover: "Le Seigneur des Anneaux" },
    { citizen: "Titanic", undercover: "Poséidon" },
    { citizen: "Le Roi Lion", undercover: "Le Livre de la Jungle" },
    { citizen: "Matrix", undercover: "Inception" },
    { citizen: "Avengers", undercover: "Justice League" },
    { citizen: "Jurassic Park", undercover: "King Kong" },
    { citizen: "Shrek", undercover: "Madagascar" },
    { citizen: "Toy Story", undercover: "Monstres et Cie" },
    { citizen: "Pirates des Caraïbes", undercover: "Moby Dick" },
    { citizen: "Fast and Furious", undercover: "Need for Speed" },
    { citizen: "James Bond", undercover: "Mission Impossible" },
    { citizen: "Alien", undercover: "Predator" },
    { citizen: "Rocky", undercover: "Rambo" },
    { citizen: "La Reine des Neiges", undercover: "Raiponce" },
    { citizen: "Terminator", undercover: "RoboCop" },
    { citizen: "Indiana Jones", undercover: "Lara Croft" },
    { citizen: "Gladiator", undercover: "Troie" },
    { citizen: "Astérix", undercover: "Tintin" },
    { citizen: "OSS 117", undercover: "Austin Powers" },
  ],

  nature: [
    { citizen: "Montagne", undercover: "Colline" },
    { citizen: "Océan", undercover: "Mer" },
    { citizen: "Forêt", undercover: "Jungle" },
    { citizen: "Rivière", undercover: "Ruisseau" },
    { citizen: "Désert", undercover: "Plage" },
    { citizen: "Volcan", undercover: "Geyser" },
    { citizen: "Lac", undercover: "Étang" },
    { citizen: "Cascade", undercover: "Fontaine" },
    { citizen: "Soleil", undercover: "Lune" },
    { citizen: "Étoile", undercover: "Planète" },
    { citizen: "Orage", undercover: "Tempête" },
    { citizen: "Arc-en-ciel", undercover: "Aurore boréale" },
    { citizen: "Neige", undercover: "Grêle" },
    { citizen: "Rose", undercover: "Tulipe" },
    { citizen: "Chêne", undercover: "Sapin" },
    { citizen: "Champignon", undercover: "Truffe" },
    { citizen: "Corail", undercover: "Algue" },
    { citizen: "Glacier", undercover: "Iceberg" },
    { citizen: "Grotte", undercover: "Caverne" },
    { citizen: "Île", undercover: "Presqu'île" },
    { citizen: "Prairie", undercover: "Savane" },
    { citizen: "Marais", undercover: "Mangrove" },
  ],

  objets: [
    { citizen: "Stylo", undercover: "Crayon" },
    { citizen: "Chaise", undercover: "Tabouret" },
    { citizen: "Montre", undercover: "Horloge" },
    { citizen: "Lunettes", undercover: "Jumelles" },
    { citizen: "Téléphone", undercover: "Talkie-walkie" },
    { citizen: "Valise", undercover: "Sac à dos" },
    { citizen: "Parapluie", undercover: "Parasol" },
    { citizen: "Bougie", undercover: "Lampe" },
    { citizen: "Miroir", undercover: "Vitre" },
    { citizen: "Livre", undercover: "Magazine" },
    { citizen: "Couteau", undercover: "Ciseaux" },
    { citizen: "Clé", undercover: "Cadenas" },
    { citizen: "Tasse", undercover: "Bol" },
    { citizen: "Assiette", undercover: "Plateau" },
    { citizen: "Oreiller", undercover: "Coussin" },
    { citizen: "Écharpe", undercover: "Cravate" },
    { citizen: "Chaussure", undercover: "Sandale" },
    { citizen: "Guitare", undercover: "Ukulélé" },
    { citizen: "Vélo", undercover: "Trottinette" },
    { citizen: "Canapé", undercover: "Fauteuil" },
    { citizen: "Brosse à dents", undercover: "Peigne" },
    { citizen: "Portefeuille", undercover: "Sac à main" },
  ],
};

/**
 * Récupère la liste de tous les thèmes disponibles
 * @returns {string[]} Liste des noms de thèmes
 */
export function getThemes() {
  return Object.keys(wordBank);
}

/**
 * Récupère une paire de mots aléatoire pour un thème donné
 * @param {string} theme - Nom du thème (en minuscules)
 * @returns {{ citizen: string, undercover: string } | null} Paire de mots ou null si thème invalide
 */
export function getWordPair(theme) {
  const normalizedTheme = theme?.toLowerCase();
  const pairs = wordBank[normalizedTheme];

  if (!pairs || pairs.length === 0) {
    return null;
  }

  const randomIndex = Math.floor(Math.random() * pairs.length);
  return { ...pairs[randomIndex] };
}

/**
 * Ajoute une paire de mots personnalisée à un thème
 * Si le thème n'existe pas, il est créé automatiquement.
 * @param {string} theme - Nom du thème
 * @param {string} citizen - Mot pour les civils
 * @param {string} undercover - Mot pour l'infiltré
 * @returns {boolean} true si l'ajout a réussi
 */
export function addCustomPair(theme, citizen, undercover) {
  if (!theme || !citizen || !undercover) {
    return false;
  }

  const normalizedTheme = theme.toLowerCase();

  // Créer le thème s'il n'existe pas
  if (!wordBank[normalizedTheme]) {
    wordBank[normalizedTheme] = [];
  }

  wordBank[normalizedTheme].push({ citizen, undercover });
  return true;
}

/**
 * Récupère toutes les paires d'un thème (utile pour le debug ou l'affichage)
 * @param {string} theme - Nom du thème
 * @returns {Array} Liste des paires ou tableau vide
 */
export function getPairsByTheme(theme) {
  const normalizedTheme = theme?.toLowerCase();
  return wordBank[normalizedTheme] ? [...wordBank[normalizedTheme]] : [];
}

export default wordBank;
