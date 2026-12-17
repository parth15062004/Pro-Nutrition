import React from 'react';

/**
 * ProductVisual
 * High-fidelity, self-contained SVG packaging renderer.
 * Produces crisp, luxury matte product visuals with athletic green accents,
 * champagne foil marks, and studio specular lighting for both light and dark modes.
 */
export default function ProductVisual({ 
  type = 'tub', 
  title = 'Whey Protein', 
  subtitle = '24g Protein', 
  flavor = 'Chocolate', 
  accent = '#1F5A46',
  theme = 'charcoal',
  className = '' 
}) {
  const isSlate = theme === 'slate';
  const isPlatinum = theme === 'platinum';

  // Normalize ID strings
  const cleanTitle = title.replace(/\s+/g, '-').toLowerCase();
  const cleanFlavor = flavor.replace(/\s+/g, '-').toLowerCase();
  const bodyGradientId = `body-grad-${cleanTitle}-${cleanFlavor}`;
  const lidGradientId = `lid-grad-${cleanTitle}`;

  // Primary athletic green accent
  const greenAccent = accent === '#1e3d30' ? '#1F5A46' : accent;
  const goldAccent = '#C6A15B';

  if (type === 'bottle') {
    // Daily Vitamins Bottle
    return (
      <div className={`product-visual-wrap product-visual-bottle ${className}`}>
        <svg viewBox="0 0 240 300" className="product-svg" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <defs>
            <linearGradient id={bodyGradientId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#141716" />
              <stop offset="25%" stopColor="#232927" />
              <stop offset="60%" stopColor="#161A18" />
              <stop offset="100%" stopColor="#0D100F" />
            </linearGradient>
            <linearGradient id={lidGradientId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#1D2421" />
              <stop offset="50%" stopColor="#35403B" />
              <stop offset="100%" stopColor="#161B19" />
            </linearGradient>
            <filter id="soft-shadow-bottle" x="-15%" y="-15%" width="130%" height="135%">
              <feDropShadow dx="0" dy="18" stdDeviation="16" floodColor="#000000" floodOpacity="0.32" />
            </filter>
          </defs>

          {/* Ambient Studio Occlusion Shadow */}
          <ellipse cx="120" cy="274" rx="60" ry="12" fill="#000000" fillOpacity="0.25" />
          <ellipse cx="120" cy="274" rx="36" ry="6" fill="#000000" fillOpacity="0.4" />

          {/* Bottle Body */}
          <g filter="url(#soft-shadow-bottle)">
            {/* Neck */}
            <rect x="94" y="65" width="52" height="20" rx="3" fill={`url(#${bodyGradientId})`} />
            
            {/* Cap */}
            <rect x="88" y="42" width="64" height="26" rx="4" fill={`url(#${lidGradientId})`} stroke="#2B3632" strokeWidth="0.75" />
            {/* Cap knurling ribs */}
            {[96, 104, 112, 120, 128, 136, 144].map((x) => (
              <line key={x} x1={x} y1="44" x2={x} y2="66" stroke="#46544E" strokeWidth="1" />
            ))}

            {/* Shoulder & Main Body */}
            <path
              d="M72 105 C72 82, 90 82, 94 82 L146 82 C150 82, 168 82, 168 105 L168 250 C168 260, 160 266, 148 266 L92 266 C80 266, 72 260, 72 250 Z"
              fill={`url(#${bodyGradientId})`}
            />

            {/* Minimalist Matte Label */}
            <rect x="74" y="115" width="92" height="135" rx="3" fill="#111413" stroke="#222B27" strokeWidth="1" />
            <rect x="74" y="115" width="92" height="3.5" fill={greenAccent} />

            {/* Label Typography */}
            <text x="120" y="136" textAnchor="middle" fill="#889992" fontSize="7.5" letterSpacing="2.4" fontWeight="700">PRO NUTRITION</text>
            <text x="120" y="155" textAnchor="middle" fill="#ffffff" fontSize="11" letterSpacing="1.1" fontWeight="800">DAILY VITAMINS</text>
            
            <circle cx="120" cy="170" r="2.5" fill={goldAccent} />
            <line x1="88" y1="170" x2="112" y2="170" stroke="#222B27" strokeWidth="1" />
            <line x1="128" y1="170" x2="152" y2="170" stroke="#222B27" strokeWidth="1" />
            
            <text x="120" y="196" textAnchor="middle" fill={greenAccent} fontSize="9.5" fontWeight="800" letterSpacing="0.8">30 NUTRIENTS</text>
            <text x="120" y="214" textAnchor="middle" fill="#80918A" fontSize="7.5" letterSpacing="0.8">60 TABLETS</text>

            {/* Studio edge rim reflection */}
            <path d="M74 105 L74 250" stroke="#ffffff" strokeOpacity="0.14" strokeWidth="1.5" />
            <path d="M166 105 L166 250" stroke="#ffffff" strokeOpacity="0.06" strokeWidth="1.5" />
          </g>
        </svg>
      </div>
    );
  }

  if (type === 'jar') {
    // Creatine Jar / Wide Tub
    return (
      <div className={`product-visual-wrap product-visual-jar ${className}`}>
        <svg viewBox="0 0 240 300" className="product-svg" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <defs>
            <linearGradient id={bodyGradientId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#141716" />
              <stop offset="28%" stopColor="#252D29" />
              <stop offset="65%" stopColor="#161B19" />
              <stop offset="100%" stopColor="#0E1210" />
            </linearGradient>
            <linearGradient id={lidGradientId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#1A211D" />
              <stop offset="50%" stopColor="#36423C" />
              <stop offset="100%" stopColor="#151A18" />
            </linearGradient>
            <filter id="soft-shadow-jar" x="-15%" y="-15%" width="130%" height="135%">
              <feDropShadow dx="0" dy="18" stdDeviation="16" floodColor="#000000" floodOpacity="0.32" />
            </filter>
          </defs>

          {/* Ground shadow with contact occlusion */}
          <ellipse cx="120" cy="265" rx="76" ry="14" fill="#000000" fillOpacity="0.25" />
          <ellipse cx="120" cy="265" rx="46" ry="7" fill="#000000" fillOpacity="0.45" />

          <g filter="url(#soft-shadow-jar)">
            {/* Wide Lid */}
            <rect x="52" y="80" width="136" height="32" rx="4" fill={`url(#${lidGradientId})`} stroke="#2B3632" strokeWidth="0.75" />
            <rect x="54" y="108" width="132" height="4" fill="#0D110F" />
            {/* Ribs */}
            {[62, 74, 86, 98, 110, 122, 134, 146, 158, 170].map((x) => (
              <line key={x} x1={x} y1="84" x2={x} y2="108" stroke="#495952" strokeWidth="1" strokeOpacity="0.7" />
            ))}

            {/* Jar Body */}
            <path
              d="M56 112 L184 112 C189 112, 192 116, 192 121 L190 240 C190 250, 182 256, 170 256 L70 256 C58 256, 50 250, 50 240 L48 121 C48 116, 51 112, 56 112 Z"
              fill={`url(#${bodyGradientId})`}
            />

            {/* Label Base */}
            <rect x="52" y="125" width="136" height="115" rx="3" fill="#111413" stroke="#222B27" strokeWidth="1" />
            {/* Athletic Green Accent Ribbon */}
            <rect x="52" y="125" width="136" height="3.5" fill={greenAccent} />

            {/* Typography */}
            <text x="120" y="145" textAnchor="middle" fill="#889992" fontSize="7.5" letterSpacing="2.5" fontWeight="700">PRO NUTRITION</text>
            <text x="120" y="167" textAnchor="middle" fill="#ffffff" fontSize="13" letterSpacing="1.2" fontWeight="800">CREATINE</text>
            <text x="120" y="180" textAnchor="middle" fill={goldAccent} fontSize="8" letterSpacing="1.5" fontWeight="700">MONOHYDRATE</text>

            <rect x="84" y="193" width="72" height="18" rx="2" fill="#18201D" stroke="#26342E" strokeWidth="1" />
            <text x="120" y="205" textAnchor="middle" fill={greenAccent} fontSize="8.5" fontWeight="800" letterSpacing="0.8">3G MICRONIZED</text>

            <text x="120" y="225" textAnchor="middle" fill="#7C8F87" fontSize="7.5" letterSpacing="0.8">UNFLAVOURED • 83 SERVINGS</text>

            {/* Rim light highlight */}
            <path d="M52 118 L50 240" stroke="#ffffff" strokeOpacity="0.14" strokeWidth="1.5" />
            <path d="M188 118 L190 240" stroke="#ffffff" strokeOpacity="0.06" strokeWidth="1.5" />
          </g>
        </svg>
      </div>
    );
  }

  // Flagship Premium Tub (Whey Protein, Whey Isolate, Mass Gainer, Pre-Workout, Plant Protein)
  return (
    <div className={`product-visual-wrap product-visual-tub ${className}`}>
      <svg viewBox="0 0 260 330" className="product-svg" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id={bodyGradientId} x1="0%" y1="0%" x2="100%" y2="0%">
            {isPlatinum ? (
              <>
                <stop offset="0%" stopColor="#202423" />
                <stop offset="26%" stopColor="#3B4541" />
                <stop offset="68%" stopColor="#252C29" />
                <stop offset="100%" stopColor="#141817" />
              </>
            ) : isSlate ? (
              <>
                <stop offset="0%" stopColor="#1A221E" />
                <stop offset="28%" stopColor="#2E3A34" />
                <stop offset="65%" stopColor="#1F2824" />
                <stop offset="100%" stopColor="#121815" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#121514" />
                <stop offset="26%" stopColor="#232A27" />
                <stop offset="65%" stopColor="#151A18" />
                <stop offset="100%" stopColor="#0B0E0D" />
              </>
            )}
          </linearGradient>

          <linearGradient id={lidGradientId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#181E1B" />
            <stop offset="50%" stopColor="#323E38" />
            <stop offset="100%" stopColor="#131816" />
          </linearGradient>

          <filter id="soft-shadow-tub" x="-15%" y="-15%" width="130%" height="135%">
            <feDropShadow dx="0" dy="20" stdDeviation="18" floodColor="#000000" floodOpacity="0.32" />
          </filter>
        </defs>

        {/* Ambient Ground Shadow */}
        <ellipse cx="130" cy="298" rx="90" ry="16" fill="#000000" fillOpacity="0.25" />
        <ellipse cx="130" cy="298" rx="56" ry="8" fill="#000000" fillOpacity="0.45" />

        <g filter="url(#soft-shadow-tub)">
          {/* Tub Neck */}
          <rect x="80" y="52" width="100" height="14" rx="2" fill={`url(#${lidGradientId})`} />

          {/* Heavy Duty Lid */}
          <rect x="66" y="34" width="128" height="24" rx="4" fill={`url(#${lidGradientId})`} stroke="#2B3632" strokeWidth="0.75" />
          <rect x="68" y="55" width="124" height="3" fill="#0A0D0C" />
          {/* Lid grip grooves */}
          {[74, 84, 94, 104, 114, 124, 134, 144, 154, 164, 174, 184].map((x) => (
            <line key={x} x1={x} y1="36" x2={x} y2="54" stroke="#485952" strokeWidth="1" strokeOpacity="0.6" />
          ))}

          {/* Tub Curved Shoulder & Tapered Body */}
          <path
            d="M48 95 C48 70, 72 66, 80 66 L180 66 C188 66, 212 70, 212 95 L208 270 C208 284, 196 290, 180 290 L80 290 C64 290, 52 284, 52 270 Z"
            fill={`url(#${bodyGradientId})`}
          />

          {/* Matte Label Wrapper */}
          <rect x="52" y="102" width="156" height="165" rx="3" fill="#111413" stroke="#222B27" strokeWidth="1" />

          {/* Refined Athletic Green Ribbon */}
          <rect x="52" y="102" width="156" height="3.5" fill={greenAccent} />

          {/* Subtle Label Framing */}
          <rect x="60" y="112" width="140" height="145" rx="2" fill="none" stroke="#1D2622" strokeWidth="1" />

          {/* Brand Header */}
          <text x="130" y="130" textAnchor="middle" fill="#889992" fontSize="8.5" letterSpacing="3" fontWeight="700">
            PRO NUTRITION
          </text>
          
          {/* Main Title */}
          <text x="130" y="154" textAnchor="middle" fill="#ffffff" fontSize="13.5" letterSpacing="1" fontWeight="800">
            {title.toUpperCase()}
          </text>

          {/* Subtitle / Spec */}
          <text x="130" y="172" textAnchor="middle" fill={greenAccent} fontSize="9" letterSpacing="1.2" fontWeight="800">
            {subtitle.toUpperCase()}
          </text>

          <line x1="86" y1="184" x2="174" y2="184" stroke="#222B27" strokeWidth="1" />

          {/* Flavor Pill with Green / Accent indicator */}
          <g transform="translate(76, 196)">
            <rect x="0" y="0" width="108" height="21" rx="3" fill="#18201D" stroke="#2B3832" strokeWidth="1" />
            <circle cx="12" cy="10.5" r="3.5" fill={greenAccent} />
            <text x="24" y="14" fill="#E2EBE6" fontSize="8" letterSpacing="0.8" fontWeight="700">
              {flavor.toUpperCase()}
            </text>
          </g>

          {/* Bottom Specifications */}
          <text x="130" y="240" textAnchor="middle" fill="#70827B" fontSize="7" letterSpacing="1">
            AUTHENTIC FORMULATION • NET WT. 1 KG
          </text>

          {/* Studio specular rim highlight */}
          <path d="M52 96 L52 270" stroke="#ffffff" strokeOpacity="0.14" strokeWidth="1.5" />
          <path d="M208 96 L208 270" stroke="#ffffff" strokeOpacity="0.06" strokeWidth="1.5" />
        </g>
      </svg>
    </div>
  );
}
