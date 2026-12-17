import React from 'react';

const CATEGORY_CARDS = [
  {
    id: 'protein',
    title: 'WHEY PROTEIN',
    tagline: 'Fast absorption for muscle synthesis',
    itemCount: '3 Formulations',
    image: '/images/products/whey-protein-chocolate.jpg',
    alt: 'ProNutrition Whey Protein Formulations'
  },
  {
    id: 'creatine',
    title: 'CREATINE',
    tagline: 'Pure micronized monohydrate',
    itemCount: '2 Formulations',
    image: '/images/products/creatine-unflavoured.jpg',
    alt: 'ProNutrition Creatine Monohydrate Formulations'
  },
  {
    id: 'performance',
    title: 'PRE-WORKOUT',
    tagline: 'Sustained drive without the crash',
    itemCount: '2 Formulations',
    image: '/images/products/pre-workout-berry.jpg',
    alt: 'ProNutrition Pre-Workout Ignition Formulations'
  },
  {
    id: 'mass-gainer',
    title: 'MASS GAINER',
    tagline: 'Nutrient-dense clean calories',
    itemCount: '1 Formulation',
    image: '/images/products/mass-gainer-chocolate.jpg',
    alt: 'ProNutrition Mass Gainer Complex Formulations'
  },
  {
    id: 'plant-protein',
    title: 'PLANT PROTEIN',
    tagline: 'Fermented pea & organic rice blend',
    itemCount: '1 Formulation',
    image: '/images/products/plant-protein-cocoa.jpg',
    alt: 'ProNutrition Organic Plant Protein Formulations'
  },
  {
    id: 'vitamins',
    title: 'VITAMINS',
    tagline: 'Daily micronutrients & minerals',
    itemCount: '1 Formulation',
    image: '/images/products/daily-vitamins.jpg',
    alt: 'ProNutrition Daily Multi-Vitamins Formulations'
  }
];

export default function CategorySection({ onSelectCategory }) {
  return (
    <section className="category-section">
      <div className="container">
        <div className="section-header">
          <span className="section-label">CURATED LINEUP</span>
          <h2 className="section-title">SHOP BY CATEGORY</h2>
          <p className="section-subtitle">
            Engineered disciplines. Select a category to explore specialized formulations tailored to your training demands.
          </p>
        </div>

        <div className="category-grid">
          {CATEGORY_CARDS.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className="category-card"
              onClick={() => onSelectCategory(cat.id)}
            >
              <div className="category-card-visual">
                <img
                  src={cat.image}
                  alt={cat.alt}
                  className="category-card-img"
                  loading="lazy"
                />
              </div>

              <div className="category-card-info">
                <span className="category-card-count">{cat.itemCount}</span>
                <h3 className="category-card-title">{cat.title}</h3>
                <p className="category-card-tagline">{cat.tagline}</p>
                <div className="category-card-arrow">
                  <span>Explore</span>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M5 12h14M12 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
