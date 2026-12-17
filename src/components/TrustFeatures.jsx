import React from 'react';

const TRUST_POINTS = [
  {
    number: '01',
    title: 'HIGH-QUALITY PROTEIN',
    description: 'Carefully selected protein sources refined through micro-filtration for balanced amino acids and effortless digestibility.'
  },
  {
    number: '02',
    title: 'DISCLOSED FORMULAS',
    description: 'Clear ingredient information on every container with structured macronutrient breakdowns and flavor details.'
  },
  {
    number: '03',
    title: 'CONSISTENT STANDARDS',
    description: 'Formulated with attention to consistency and solubility, adhering to standard food-grade processing and clear packaging specifications.'
  },
  {
    number: '04',
    title: 'PERFORMANCE FIRST',
    description: 'Designed around real training needs—calibrated to mix smoothly in shaker bottles and sustain disciplined daily fitness regimens.'
  }
];

export default function TrustFeatures() {
  return (
    <section className="trust-section">
      <div className="container">
        <div className="section-header">
          <span className="section-label">STANDARDS & INTEGRITY</span>
          <h2 className="section-title">WHAT GOES INTO EVERY SCOOP</h2>
          <p className="section-subtitle">
            Crafted for the athlete who values what goes into their body as much as the effort they put in the gym.
          </p>
        </div>

        <div className="trust-editorial-grid">
          {TRUST_POINTS.map((item) => (
            <div key={item.number} className="trust-editorial-col">
              <div className="trust-number-accent">{item.number}</div>
              <h3 className="trust-item-title">{item.title}</h3>
              <p className="trust-item-desc">{item.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
