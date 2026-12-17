import React, { useState } from 'react';
import ProductVisual from './ProductVisual';

/**
 * Manifest of real, verified photographic product image assets.
 * When an asset path is verified to exist on disk in public/images/products/,
 * it is mapped here to allow immediate photographic rendering while retaining
 * complete fallback safety.
 */
export const VERIFIED_PRODUCT_ASSETS = {
  // Product slug to image path mapping
  'whey-protein-chocolate': '/images/products/whey-protein-chocolate.jpg',
  'whey-protein-vanilla': '/images/products/whey-protein-vanilla.jpg',
  'creatine-unflavoured': '/images/products/creatine-unflavoured.jpg',
  'pre-workout-berry': '/images/products/pre-workout-berry.jpg',
  'mass-gainer-chocolate': '/images/products/mass-gainer-chocolate.jpg',
  'plant-protein-cocoa': '/images/products/plant-protein-cocoa.jpg',
  'daily-vitamins': '/images/products/daily-vitamins.jpg',
  'whey-isolate-salted-caramel': '/images/products/whey-isolate-salted-caramel.jpg'
};

/**
 * ProductImage
 *
 * Bridge component transitioning from SVG illustrations (ProductVisual) to real
 * photographic product image assets.
 *
 * Hierarchy of image source resolution:
 * 1. `product.images[0]` if non-empty string
 * 2. `product.thumbnail` if non-empty string
 * 3. `VERIFIED_PRODUCT_ASSETS[product.slug]`
 *
 * Safe Fallback Guarantee:
 * If no image candidate is specified or if the <img> fails to load (onError), the component
 * gracefully falls back to `<ProductVisual>`, ensuring 0 layout shifts, 0 broken images,
 * and 100% backward visual compatibility.
 */
export default function ProductImage({
  product,
  visual,
  flavor,
  className = '',
  imageClassName = '',
  alt
}) {
  const [hasError, setHasError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  // Extract visual configuration and active flavor
  const visualConfig = visual || product?.visual || {};
  const activeFlavor = flavor || visualConfig.flavor || product?.flavor || '';

  // Determine potential image candidate
  const imageCandidate =
    (Array.isArray(product?.images) && product.images.length > 0 && product.images[0]) ||
    product?.thumbnail ||
    (product?.slug && VERIFIED_PRODUCT_ASSETS[product.slug]) ||
    null;

  // Descriptive alt text for accessibility
  const altText =
    alt ||
    (product
      ? `${product.name} ${activeFlavor ? `- ${activeFlavor}` : ''} (${product.categoryLabel || 'ProNutrition'})`
      : 'ProNutrition Product');

  // If no image candidate or if image loading encountered an error, fall back to ProductVisual
  if (!imageCandidate || hasError) {
    return (
      <ProductVisual
        {...visualConfig}
        flavor={activeFlavor}
        className={className}
      />
    );
  }

  return (
    <div className={`product-real-image-wrap ${className}`}>
      <img
        src={imageCandidate}
        alt={altText}
        className={`product-real-image ${imageClassName} ${isLoaded ? 'is-loaded' : 'is-loading'}`}
        onError={() => setHasError(true)}
        onLoad={() => setIsLoaded(true)}
        loading="lazy"
      />
      {!isLoaded && (
        <div className="product-image-placeholder" aria-hidden="true">
          <ProductVisual
            {...visualConfig}
            flavor={activeFlavor}
            className={className}
          />
        </div>
      )}
    </div>
  );
}
