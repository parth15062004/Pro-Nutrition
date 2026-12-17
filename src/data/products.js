/**
 * ProNutrition UI Constants & Catalog Metadata
 * 
 * NOTE: As of Phase 7 & 8, runtime product data is authoritatively served
 * from the MongoDB `products` collection via the Express REST API (/api/v1/products).
 * Hardcoded product records have been removed from this file to ensure a single source of truth.
 */

export const CATEGORIES = [
  { id: 'all', label: 'All Products' },
  { id: 'protein', label: 'Whey Protein', description: 'Ultra-filtered formulas for muscle recovery' },
  { id: 'creatine', label: 'Creatine', description: 'Pure micronized performance support' },
  { id: 'performance', label: 'Pre-Workout', description: 'Clean focus and training endurance' },
  { id: 'mass-gainer', label: 'Mass Gainer', description: 'Calorie and macro surplus for growth' },
  { id: 'plant-protein', label: 'Plant Protein', description: 'Fermented organic dairy-free blends' },
  { id: 'vitamins', label: 'Vitamins', description: 'Daily micronutrients and mineral balance' }
];

export const PROTEIN_FINDER_GOALS = [
  {
    id: 'build-muscle',
    title: 'Build Muscle',
    subtitle: 'High-protein, moderate carbs for clean hypertrophy',
    recommendedProductId: 'whey-protein-chocolate',
    reason: 'Our flagship 100% Whey Protein provides 24g of rapid-digesting protein with 5.5g BCAAs per scoop to support muscle synthesis and recovery after resistance sessions.'
  },
  {
    id: 'gain-weight',
    title: 'Gain Weight',
    subtitle: 'Caloric density and complex carbohydrates for mass surplus',
    recommendedProductId: 'mass-gainer-chocolate',
    reason: 'Engineered with 50g protein and sustained-release oat carbohydrates, this provides high-density clean calories without unnecessary sugar spikes.'
  },
  {
    id: 'stay-lean',
    title: 'Stay Lean',
    subtitle: 'Highest protein purity with minimal carbohydrates and fats',
    recommendedProductId: 'whey-isolate-salted-caramel',
    reason: 'Cross-flow micro-filtered Whey Isolate yields 27g of pure protein with zero fat and under 1g carbohydrates, ideal for caloric deficit or cutting phases.'
  },
  {
    id: 'plant-based',
    title: 'Plant-Based',
    subtitle: '100% vegan, dairy-free complete amino acid profile',
    recommendedProductId: 'plant-protein-cocoa',
    reason: 'Fermented pea and organic brown rice protein deliver a full amino acid profile with smooth digestion and zero dairy or bloating.'
  }
];
