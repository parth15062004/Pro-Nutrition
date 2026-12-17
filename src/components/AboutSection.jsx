import React from 'react';

export default function AboutSection({ onExploreShop }) {
  return (
    <section id="about" className="about-section">
      <div className="container">
        <div className="about-editorial-wrap">
          <div className="about-content-col">
            <span className="section-label">OUR PHILOSOPHY</span>
            <h2 className="about-headline">BUILT FOR THE WAY YOU TRAIN.</h2>
            <p className="about-lead">
              Pro Nutrition is built around a simple idea — better nutrition makes better training possible.
            </p>
            <p className="about-text">
              We eliminate unnecessary additives, excessive sweetness, and confusing marketing jargon. 
              Instead, we deliver pure, purposeful macro and micronutrient profiles that respect the hours you spend training.
            </p>

            <div className="about-metrics-row">
              <div className="about-metric">
                <span className="metric-figure">Disclosed</span>
                <span className="metric-label">Macro Profiles</span>
              </div>
              <div className="about-metric">
                <span className="metric-figure">Simple</span>
                <span className="metric-label">Open Blends</span>
              </div>
              <div className="about-metric">
                <span className="metric-figure">Instant</span>
                <span className="metric-label">Mixability</span>
              </div>
            </div>

            <div className="about-action">
              <button 
                type="button" 
                className="btn-primary" 
                onClick={onExploreShop}
              >
                DISCOVER THE RANGE
              </button>
            </div>
          </div>

          <div className="about-visual-col">
            <div className="about-monolith">
              <div className="monolith-inner">
                <div className="monolith-label-top">PRO NUTRITION</div>
                <div className="monolith-quote">
                  "Train with discipline. Supplement with clarity."
                </div>
                <div className="monolith-badge-bottom">
                  <span>PIONEERING FUNCTIONAL INTEGRITY</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
