/**
 * Category metadata for WordHunt 3D.
 */
export const CATEGORIES = [
  {
    id: 'animals',
    name: 'Animals',
    icon: 'PawPrint',
    description: 'Wildlife, birds, sea creatures, and household pets.',
    color: '#34D399',
  },
  {
    id: 'technology',
    name: 'Technology',
    icon: 'Cpu',
    description: 'Devices, networks, hardware, and digital innovation.',
    color: '#7C5CFC',
  },
  {
    id: 'science',
    name: 'Science',
    icon: 'Atom',
    description: 'Physics, chemistry, biology, and lab discoveries.',
    color: '#39D5C8',
  },
  {
    id: 'nature',
    name: 'Nature',
    icon: 'Trees',
    description: 'Forests, weather, oceans, and natural wonders.',
    color: '#4ADE80',
  },
  {
    id: 'food',
    name: 'Food',
    icon: 'Utensils',
    description: 'Dishes, ingredients, fruits, and global cuisine.',
    color: '#FFD166',
  },
  {
    id: 'geography',
    name: 'Geography',
    icon: 'Globe2',
    description: 'Countries, landforms, capitals, and world regions.',
    color: '#60A5FA',
  },
  {
    id: 'sports',
    name: 'Sports',
    icon: 'Trophy',
    description: 'Athletics, arenas, championships, and teamwork.',
    color: '#F97316',
  },
  {
    id: 'space',
    name: 'Space',
    icon: 'Orbit',
    description: 'Planets, galaxies, stars, and cosmic missions.',
    color: '#A78BFA',
  },
  {
    id: 'programming',
    name: 'Programming',
    icon: 'Code2',
    description: 'Algorithms, frameworks, data, and software craft.',
    color: '#2DD4BF',
  },
  {
    id: 'general',
    name: 'General Knowledge',
    icon: 'Sparkles',
    description: 'History, arts, culture, and everyday wisdom.',
    color: '#FB7185',
  },
  {
    id: 'ocean',
    name: 'Ocean & Marine',
    icon: 'Waves',
    description: 'Coral reefs, deep trenches, tides, and marine life.',
    color: '#38BDF8',
  },
  {
    id: 'music',
    name: 'Music & Arts',
    icon: 'Music',
    description: 'Instruments, rhythms, genres, and performance.',
    color: '#E879F9',
  },
  {
    id: 'mythology',
    name: 'Mythology',
    icon: 'Crown',
    description: 'Legends, dragons, heroes, and ancient epics.',
    color: '#FBBF24',
  },
  {
    id: 'travel',
    name: 'Travel & Adventure',
    icon: 'Compass',
    description: 'Landmarks, expeditions, maps, and destinations.',
    color: '#22D3EE',
  },
];

export const RANDOM_CATEGORY = {
  id: 'random',
  name: 'Random Category',
  icon: 'Shuffle',
  description: 'Surprise yourself with a randomly chosen category.',
  color: '#7C5CFC',
};

export function getCategoryById(id) {
  if (id === 'random') return RANDOM_CATEGORY;
  return CATEGORIES.find((c) => c.id === id) || CATEGORIES[0];
}
