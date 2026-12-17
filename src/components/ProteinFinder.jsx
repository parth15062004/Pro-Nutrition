import React, { useState } from 'react';
import { PROTEIN_FINDER_GOALS } from '../data/products';
import ProductImage from './ProductImage';

export default function ProteinFinder({ products = [], loading = false, onQuickView, onAddToCart }) {
  const [selectedGoalId, setSelectedGoalId] = useState('build-muscle');

  const currentGoal = PROTEIN_FINDER_GOALS.find(g => g.id === selectedGoalId) || PROTEIN_FINDER_GOALS[0];
  const recommendedProduct = products.find(p => p.id === currentGoal.recommendedProductId);

  return (
    <section id="finder" className="finder-section">
      <div className="container">
        <div className="section-header text-center">
          <span className="section-label">INTERACTIVE FORMULA ADVISOR</span>
          <h2 className="section-title">FIND YOUR PROTEIN</h2>
          <p className="section-subtitle center-sub">
            Precision begins with objective. Select your primary physical training priority to pinpoint the tailored formulation.
          </p>
        </div>

        <div className="finder-layout">
          {/* Goal Selector Tabs / Cards */}
          <div className="finder-goals-column">
            <h3 className="finder-column-heading">1. WHAT IS YOUR GOAL?</h3>
            <div className="finder-goals-list" role="radiogroup" aria-label="Physical Training Goal">
              {PROTEIN_FINDER_GOALS.map((goal) => {
                const isSelected = goal.id === selectedGoalId;
                return (
                  <button
                    key={goal.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    className={`finder-goal-card ${isSelected ? 'is-selected' : ''}`}
                    onClick={() => setSelectedGoalId(goal.id)}
                  >
                    <div className="finder-goal-radio-indicator">
                      <span className="radio-inner-dot"></span>
                    </div>
                    <div className="finder-goal-text">
                      <h4 className="finder-goal-title">{goal.title}</h4>
                      <p className="finder-goal-sub">{goal.subtitle}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dynamic Recommendation Panel */}
          <div className="finder-recommendation-column">
            <h3 className="finder-column-heading">2. RECOMMENDED FORMULATION</h3>

            {recommendedProduct ? (
              <div className="finder-rec-card">
                <div className="finder-rec-top">
                  <span className="finder-rec-badge">OPTIMAL FIT</span>
                  <span className="finder-rec-category">{recommendedProduct.categoryLabel}</span>
                </div>

                <div className="finder-rec-body">
                  <div className="finder-rec-visual">
                    <ProductImage 
                      product={recommendedProduct}
                      visual={recommendedProduct.visual} 
                      className="finder-product-render"
                    />
                  </div>

                  <div className="finder-rec-details">
                    <h4 className="finder-rec-product-name">{recommendedProduct.name}</h4>
                    <p className="finder-rec-tagline">{recommendedProduct.tagline}</p>
                    
                    <div className="finder-reason-box">
                      <span className="finder-reason-title">WHY THIS SUITS YOUR GOAL:</span>
                      <p className="finder-reason-text">{currentGoal.reason}</p>
                    </div>

                    <div className="finder-macros-mini">
                      <div className="macro-chip">
                        <span className="macro-chip-val">{recommendedProduct.proteinPerServing}</span>
                        <span className="macro-chip-lbl">Protein</span>
                      </div>
                      <div className="macro-chip">
                        <span className="macro-chip-val">{recommendedProduct.bcaaPerServing}</span>
                        <span className="macro-chip-lbl">BCAAs</span>
                      </div>
                      <div className="macro-chip">
                        <span className="macro-chip-val">{recommendedProduct.servingSize}</span>
                        <span className="macro-chip-lbl">Serving</span>
                      </div>
                    </div>

                    <div className="finder-rec-footer">
                      <div className="finder-rec-pricing">
                        <span className="rec-price">₹{recommendedProduct.price.toLocaleString()}</span>
                        {recommendedProduct.oldPrice && (
                          <span className="rec-old-price">₹{recommendedProduct.oldPrice.toLocaleString()}</span>
                        )}
                      </div>

                      <div className="finder-rec-buttons">
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => onQuickView(recommendedProduct)}
                        >
                          DETAILS
                        </button>
                        <button
                          type="button"
                          className="btn-primary"
                          onClick={() => onAddToCart(recommendedProduct)}
                        >
                          ADD TO CART
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="finder-empty-state">
                <p>{loading ? "Loading formulations..." : "Select a goal to view the recommended formulation."}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
