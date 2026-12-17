import React, { useState, useEffect, useCallback } from 'react';
import ProductImage from './ProductImage';
import { useAuth } from '../context/AuthContext';
import * as reviewService from '../services/reviewService';

export default function ProductModal({ 
  product, 
  onClose, 
  onAddToCart, 
  isWishlisted, 
  onToggleWishlist,
  onReviewUpdated,
  onShowToast
}) {
  const { user, isAuthenticated, openAuthModal } = useAuth();

  const [quantity, setQuantity] = useState(1);
  const [selectedFlavor, setSelectedFlavor] = useState(product?.flavor || '');

  // Review System State
  const [reviews, setReviews] = useState([]);
  const [stats, setStats] = useState({
    averageRating: product?.rating ?? 0,
    totalReviews: product?.reviewsCount ?? 0,
    distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 5,
    totalPages: 0,
    totalReviews: 0
  });
  const [sort, setSort] = useState('newest');
  const [isLoadingReviews, setIsLoadingReviews] = useState(false);

  // Eligibility & Review Form State
  const [eligibility, setEligibility] = useState({
    eligible: false,
    hasExistingReview: false,
    existingReview: null
  });
  const [isWriting, setIsWriting] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingReviewId, setEditingReviewId] = useState(null);
  const [formRating, setFormRating] = useState(5);
  const [formTitle, setFormTitle] = useState('');
  const [formComment, setFormComment] = useState('');
  const [formError, setFormError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load reviews and stats for the current product
  const loadReviews = useCallback(async (page = 1, currentSort = sort) => {
    if (!product?.slug) return;
    setIsLoadingReviews(true);
    try {
      const data = await reviewService.getProductReviews(product.slug, {
        page,
        limit: 5,
        sort: currentSort
      });
      if (data.success) {
        setReviews(data.reviews || []);
        if (data.stats) {
          setStats(data.stats);
          onReviewUpdated?.(product.slug, data.stats);
        }
        if (data.pagination) {
          setPagination(data.pagination);
        }
      }
    } catch (err) {
      console.warn("Could not load product reviews:", err.message);
    } finally {
      setIsLoadingReviews(false);
    }
  }, [product?.slug, sort, onReviewUpdated]);

  // Load customer eligibility
  const loadEligibility = useCallback(async () => {
    if (!product?.slug || !isAuthenticated) {
      setEligibility({
        eligible: false,
        hasExistingReview: false,
        existingReview: null
      });
      return;
    }
    try {
      const data = await reviewService.getReviewEligibility(product.slug);
      if (data.success) {
        setEligibility({
          eligible: Boolean(data.eligible),
          hasExistingReview: Boolean(data.hasExistingReview),
          existingReview: data.existingReview || null
        });
      }
    } catch {
      // Unauthenticated or network error defaults to non-eligible
      setEligibility({
        eligible: false,
        hasExistingReview: false,
        existingReview: null
      });
    }
  }, [product?.slug, isAuthenticated]);

  useEffect(() => {
    if (product?.slug) {
      loadReviews(1, sort);
      loadEligibility();
    }
  }, [product?.slug, loadReviews, loadEligibility, sort]);

  // Close on Escape key & manage scroll lock
  useEffect(() => {
    if (!product) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    document.body.classList.add('modal-open');

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.classList.remove('modal-open');
    };
  }, [product, onClose]);

  if (!product) return null;

  const handleDecrease = () => {
    if (quantity > 1) {
      setQuantity(quantity - 1);
    }
  };

  const handleIncrease = () => {
    setQuantity(quantity + 1);
  };

  const handleAdd = () => {
    onAddToCart({
      ...product,
      flavor: selectedFlavor
    }, quantity);
    onClose();
  };

  // Review Form Controls
  const handleStartWrite = () => {
    setFormRating(5);
    setFormTitle('');
    setFormComment('');
    setFormError(null);
    setIsEditing(false);
    setEditingReviewId(null);
    setIsWriting(true);
  };

  const handleStartEdit = (existing = eligibility.existingReview) => {
    if (!existing) return;
    setFormRating(existing.rating || 5);
    setFormTitle(existing.title || '');
    setFormComment(existing.comment || '');
    setFormError(null);
    setIsEditing(true);
    setEditingReviewId(existing._id);
    setIsWriting(true);
  };

  const handleCancelForm = () => {
    setIsWriting(false);
    setIsEditing(false);
    setEditingReviewId(null);
    setFormError(null);
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    setFormError(null);

    const cleanComment = formComment.trim();
    if (cleanComment.length < 5) {
      setFormError("Review comment must be at least 5 characters.");
      return;
    }
    if (cleanComment.length > 2000) {
      setFormError("Review comment cannot exceed 2000 characters.");
      return;
    }

    setIsSubmitting(true);
    try {
      let res;
      if (isEditing) {
        res = await reviewService.updateReview(
          product.slug,
          {
            rating: formRating,
            title: formTitle.trim(),
            comment: cleanComment
          },
          editingReviewId
        );
      } else {
        res = await reviewService.createReview(product.slug, {
          rating: formRating,
          title: formTitle.trim(),
          comment: cleanComment
        });
      }

      if (res.success) {
        onShowToast?.(
          isEditing ? "Review updated successfully." : "Review submitted successfully.",
          "success"
        );
        handleCancelForm();
        await loadReviews(1, sort);
        await loadEligibility();
      }
    } catch (err) {
      setFormError(err.message || "Failed to submit review. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    if (!window.confirm("Are you sure you want to delete your review?")) {
      return;
    }

    try {
      const res = await reviewService.deleteReview(product.slug, reviewId);
      if (res.success) {
        onShowToast?.("Review deleted successfully.", "info");
        handleCancelForm();
        await loadReviews(1, sort);
        await loadEligibility();
      }
    } catch (err) {
      onShowToast?.(err.message || "Failed to delete review.", "error");
    }
  };

  const handleSortChange = (newSort) => {
    setSort(newSort);
    loadReviews(1, newSort);
  };

  const handlePageChange = (newPage) => {
    loadReviews(newPage, sort);
  };

  const ratingDescriptors = {
    5: "5 - Excellent",
    4: "4 - Very Good",
    3: "3 - Average",
    2: "2 - Below Average",
    1: "1 - Poor"
  };

  const hasReviews = (stats.totalReviews ?? 0) > 0;
  const currentAvgRating = hasReviews ? Number(stats.averageRating).toFixed(1) : "0.0";
  const currentReviewCount = stats.totalReviews ?? 0;

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="modal-product-title">
      <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
        {/* Close Button */}
        <button 
          type="button" 
          className="modal-close-btn" 
          onClick={onClose}
          aria-label="Close product details"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        <div className="modal-content-grid">
          {/* Left: Product Visual */}
          <div className="modal-visual-side">
            <div className="modal-visual-wrapper">
              <ProductImage 
                product={product}
                visual={product.visual} 
                flavor={selectedFlavor} 
                className="modal-visual-render"
              />
            </div>
            <div className="modal-guarantee-strip">
              <span>ATHLETE NUTRITION • STRUCTURED FORMULATION</span>
            </div>
          </div>

          {/* Right: Product Details & Controls */}
          <div className="modal-info-side">
            <div className="modal-category-row">
              <span className="modal-category-label">{product.categoryLabel}</span>
              {product.bestseller && (
                <span className="bestseller-pill">BESTSELLER</span>
              )}
            </div>

            <h2 id="modal-product-title" className="modal-title">{product.name}</h2>
            
            {/* Dynamic Honest Rating Row */}
            <div className="modal-rating-row">
              <div className="modal-stars">
                {[...Array(5)].map((_, i) => (
                  <svg key={i} width="14" height="14" viewBox="0 0 24 24" fill={hasReviews && i < Math.round(stats.averageRating) ? "#b89349" : "#d1d5db"}>
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                  </svg>
                ))}
              </div>
              <span className="modal-rating-text">{currentAvgRating}</span>
              <span className="modal-reviews-count">
                {hasReviews ? `(${currentReviewCount} athlete ${currentReviewCount === 1 ? 'review' : 'reviews'})` : "(No reviews yet)"}
              </span>
            </div>

            <div className="modal-price-row">
              <span className="modal-price">₹{product.price.toLocaleString()}</span>
              {product.oldPrice && (
                <span className="modal-old-price">₹{product.oldPrice.toLocaleString()}</span>
              )}
              <span className="modal-tax-note">Inclusive of all taxes</span>
            </div>

            <p className="modal-description">{product.description}</p>

            {/* Nutrition Highlights Grid */}
            <div className="modal-specs-grid">
              <div className="modal-spec-card">
                <span className="modal-spec-label">Protein / Scoop</span>
                <span className="modal-spec-value">{product.proteinPerServing}</span>
              </div>
              <div className="modal-spec-card">
                <span className="modal-spec-label">Serving Size</span>
                <span className="modal-spec-value">{product.servingSize}</span>
              </div>
              <div className="modal-spec-card">
                <span className="modal-spec-label">BCAAs</span>
                <span className="modal-spec-value">{product.bcaaPerServing}</span>
              </div>
              <div className="modal-spec-card">
                <span className="modal-spec-label">Total Servings</span>
                <span className="modal-spec-value">{product.servingsPerContainer}</span>
              </div>
            </div>

            {/* Flavor Selection */}
            {product.availableFlavors && product.availableFlavors.length > 1 && (
              <div className="modal-flavor-section">
                <label className="modal-field-label">FLAVOR: <span className="selected-flavor-name">{selectedFlavor}</span></label>
                <div className="flavor-options-group">
                  {product.availableFlavors.map((flv) => (
                    <button
                      key={flv}
                      type="button"
                      className={`flavor-pill-btn ${selectedFlavor === flv ? 'is-selected' : ''}`}
                      onClick={() => setSelectedFlavor(flv)}
                    >
                      {flv}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity Selector & Add To Cart */}
            <div className="modal-actions-row">
              <div className="modal-quantity-selector" aria-label="Select quantity">
                <button 
                  type="button" 
                  className="qty-btn" 
                  onClick={handleDecrease}
                  aria-label="Decrease quantity"
                  disabled={quantity <= 1}
                >
                  −
                </button>
                <span className="qty-value">{quantity}</span>
                <button 
                  type="button" 
                  className="qty-btn" 
                  onClick={handleIncrease}
                  aria-label="Increase quantity"
                >
                  +
                </button>
              </div>

              <button 
                type="button" 
                className="btn-primary modal-add-btn" 
                onClick={handleAdd}
              >
                ADD TO CART • ₹{(product.price * quantity).toLocaleString()}
              </button>

              <button 
                type="button" 
                className={`modal-wishlist-toggle ${isWishlisted ? 'is-active' : ''}`}
                onClick={() => onToggleWishlist(product)}
                aria-label="Toggle wishlist"
                title={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill={isWishlisted ? "#8f2d36" : "none"} stroke={isWishlisted ? "#8f2d36" : "currentColor"} strokeWidth="1.75">
                  <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        {/* ==========================================================================
            CUSTOMER REVIEWS & ATHLETE RATINGS SECTION (BATCH 4)
            ========================================================================== */}
        <div className="modal-reviews-section">
          <div className="reviews-section-header">
            <span className="reviews-kicker">COMMUNITY RATINGS & FEEDBACK</span>
            <h3 className="reviews-main-title">Customer Reviews</h3>
          </div>

          {/* Overview Score & 5-Star Distribution */}
          <div className="reviews-overview-grid">
            <div className="reviews-score-summary">
              <span className="reviews-big-score">{currentAvgRating}</span>
              <div className="reviews-stars-visual">
                {[...Array(5)].map((_, i) => (
                  <svg key={i} width="16" height="16" viewBox="0 0 24 24" fill={hasReviews && i < Math.round(stats.averageRating) ? "#b89349" : "#d1d5db"}>
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                  </svg>
                ))}
              </div>
              <span className="reviews-count-caption">
                {hasReviews
                  ? `Based on ${currentReviewCount} verified ${currentReviewCount === 1 ? 'review' : 'reviews'}`
                  : "No customer reviews yet"}
              </span>
            </div>

            <div className="reviews-distribution-bars">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = stats.distribution?.[star] || 0;
                const percentage = hasReviews ? Math.round((count / currentReviewCount) * 100) : 0;
                return (
                  <div key={star} className="distribution-row">
                    <span className="dist-star-label">
                      {star}
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="#b89349">
                        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                      </svg>
                    </span>
                    <div className="dist-bar-track">
                      <div className="dist-bar-fill" style={{ width: `${percentage}%` }} />
                    </div>
                    <span className="dist-count-label">{count}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Action / Eligibility Banner */}
          <div className="reviews-action-banner">
            {!isAuthenticated ? (
              <div className="reviews-prompt-box">
                <p className="reviews-notice-text">
                  Have you purchased this product? Sign in to share your verified review.
                </p>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => openAuthModal('login')}
                  style={{ padding: '0.45rem 1rem', fontSize: '0.78rem' }}
                >
                  SIGN IN TO REVIEW
                </button>
              </div>
            ) : eligibility.hasExistingReview ? (
              <div className="reviews-user-existing">
                <span className="user-existing-label">✓ You have reviewed this product</span>
                <div className="existing-actions-group">
                  {!isWriting && (
                    <>
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => handleStartEdit()}
                        style={{ padding: '0.4rem 0.9rem', fontSize: '0.75rem' }}
                      >
                        EDIT MY REVIEW
                      </button>
                      <button
                        type="button"
                        className="btn-text-danger"
                        onClick={() => handleDeleteReview(eligibility.existingReview?._id)}
                      >
                        DELETE
                      </button>
                    </>
                  )}
                </div>
              </div>
            ) : eligibility.eligible ? (
              !isWriting && (
                <div className="reviews-prompt-box">
                  <p className="reviews-notice-text">
                    You have an eligible purchase! Share your feedback with the athlete community.
                  </p>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={handleStartWrite}
                    style={{ padding: '0.5rem 1.25rem', fontSize: '0.78rem' }}
                  >
                    WRITE A VERIFIED REVIEW
                  </button>
                </div>
              )
            ) : (
              <div className="reviews-notice-box">
                <p className="reviews-notice-text">
                  <strong>Verified Purchase Policy:</strong> Only customers with a confirmed order containing this product can submit a review.
                </p>
              </div>
            )}
          </div>

          {/* Write / Edit Review Form */}
          {isWriting && (
            <form className="reviews-form-card" onSubmit={handleSubmitReview}>
              <h4 className="reviews-form-title">
                {isEditing ? "Edit Your Verified Review" : "Write a Verified Review"}
              </h4>

              {formError && (
                <div className="review-error-banner" role="alert">
                  {formError}
                </div>
              )}

              {/* Star Rating Picker */}
              <div className="form-group-rating">
                <label className="rating-picker-label">Rating</label>
                <div className="rating-stars-picker">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      className="star-pick-btn"
                      onClick={() => setFormRating(star)}
                      aria-label={`Select ${star} stars`}
                    >
                      <svg width="22" height="22" viewBox="0 0 24 24" fill={star <= formRating ? "#b89349" : "#d1d5db"}>
                        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                      </svg>
                    </button>
                  ))}
                  <span className="rating-descriptor">{ratingDescriptors[formRating]}</span>
                </div>
              </div>

              {/* Review Title Input */}
              <div className="form-group-text">
                <label className="form-field-label">
                  Review Heading
                  <span className="form-field-limit">{formTitle.length}/120</span>
                </label>
                <input
                  type="text"
                  className="review-input-text"
                  placeholder="e.g. Clean taste and rapid recovery"
                  maxLength={120}
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                />
              </div>

              {/* Review Comment Textarea */}
              <div className="form-group-text">
                <label className="form-field-label">
                  Your Review
                  <span className="form-field-limit">{formComment.length}/2000 (min 5)</span>
                </label>
                <textarea
                  className="review-textarea"
                  placeholder="Share details on flavour, mixability, formulation, digestion, and results..."
                  rows={4}
                  maxLength={2000}
                  value={formComment}
                  onChange={(e) => setFormComment(e.target.value)}
                  required
                />
              </div>

              {/* Form Buttons */}
              <div className="form-actions-row">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={handleCancelForm}
                  disabled={isSubmitting}
                  style={{ padding: '0.5rem 1.25rem', fontSize: '0.78rem' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={isSubmitting}
                  style={{ padding: '0.5rem 1.5rem', fontSize: '0.78rem' }}
                >
                  {isSubmitting ? "Submitting..." : (isEditing ? "Save Changes" : "Submit Review")}
                </button>
              </div>
            </form>
          )}

          {/* Review List Controls */}
          {hasReviews && (
            <div className="reviews-list-controls">
              <span className="reviews-list-count">
                Showing {reviews.length} of {currentReviewCount} {currentReviewCount === 1 ? 'review' : 'reviews'}
              </span>
              <div className="reviews-sort-wrap">
                <label htmlFor="reviews-sort-select">Sort by:</label>
                <select
                  id="reviews-sort-select"
                  className="reviews-sort-select"
                  value={sort}
                  onChange={(e) => handleSortChange(e.target.value)}
                >
                  <option value="newest">Newest First</option>
                  <option value="highest">Highest Rating</option>
                  <option value="lowest">Lowest Rating</option>
                </select>
              </div>
            </div>
          )}

          {/* Reviews List */}
          {isLoadingReviews ? (
            <div className="reviews-empty-box">
              <p className="reviews-empty-sub">Loading reviews...</p>
            </div>
          ) : !hasReviews ? (
            <div className="reviews-empty-box">
              <svg className="reviews-empty-icon" width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
              <h4 className="reviews-empty-heading">No Athlete Reviews Yet</h4>
              <p className="reviews-empty-sub">
                Be the first verified customer to share your thoughts on {product.name}.
              </p>
            </div>
          ) : (
            <div className="reviews-cards-stack">
              {reviews.map((rev) => {
                const isOwner = user && rev.user?._id === user.id;
                const dateStr = rev.createdAt
                  ? new Date(rev.createdAt).toLocaleDateString('en-IN', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric'
                    })
                  : '';

                return (
                  <div key={rev._id} className="review-card">
                    <div className="review-card-top">
                      <div className="review-card-rating">
                        {[...Array(5)].map((_, i) => (
                          <svg key={i} width="14" height="14" viewBox="0 0 24 24" fill={i < rev.rating ? "#b89349" : "#d1d5db"}>
                            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                          </svg>
                        ))}
                      </div>
                      <span className="review-card-date">{dateStr}</span>
                    </div>

                    {rev.title && (
                      <h4 className="review-card-title">{rev.title}</h4>
                    )}

                    <div className="review-card-meta">
                      <span className="reviewer-name">{rev.user?.name || "Verified Customer"}</span>
                      {rev.verifiedPurchase && (
                        <span className="verified-buyer-pill">
                          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                          VERIFIED PURCHASE
                        </span>
                      )}
                      {isOwner && <span className="my-review-pill">YOUR REVIEW</span>}
                    </div>

                    <p className="review-card-comment">{rev.comment}</p>

                    {isOwner && (
                      <div className="review-card-actions">
                        <button
                          type="button"
                          className="btn-card-action btn-edit"
                          onClick={() => handleStartEdit(rev)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn-card-action btn-delete"
                          onClick={() => handleDeleteReview(rev._id)}
                        >
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="reviews-pagination">
              <button
                type="button"
                className="pagination-btn"
                disabled={pagination.page <= 1}
                onClick={() => handlePageChange(pagination.page - 1)}
              >
                ← Previous
              </button>
              <span className="pagination-page-info">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                type="button"
                className="pagination-btn"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => handlePageChange(pagination.page + 1)}
              >
                Next →
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
