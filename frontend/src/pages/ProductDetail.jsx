import { useState, useMemo, useRef, useEffect } from 'react';
import { useSelector } from 'react-redux';
import {
  ChevronRight,
  Heart,
  ShoppingCart,
  Zap,
  Truck,
  RotateCcw,
  ShieldCheck,
  CheckCircle2,
  Trash2,
  X,
} from 'lucide-react';
import productApi from '../api/productApi';
import { useWishlist } from '../hooks/useStorefront';
import { navigate } from '../utils/navigation';
import ProductCard from '../components/ProductCard/ProductCard';
import Toast from '../components/Toast/Toast';
import styles from './ProductDetail.module.scss';

function normalizeProduct(raw) {
  if (!raw) return null;
  const baseAmount =
    typeof raw.price === 'object' && raw.price !== null
      ? Number(raw.price.amount ?? 0)
      : Number(raw.price ?? 0);
  const hasDiscount =
    raw.discountPrice !== undefined &&
    raw.discountPrice !== null &&
    Number(raw.discountPrice) > 0 &&
    Number(raw.discountPrice) < baseAmount;
  const sellingPrice = hasDiscount ? Number(raw.discountPrice) : baseAmount;
  const mrp = hasDiscount ? baseAmount : null;
  const discount = hasDiscount
    ? Math.round(((baseAmount - Number(raw.discountPrice)) / baseAmount) * 100)
    : 0;
  const images = Array.isArray(raw.images)
    ? raw.images.map((img) => (typeof img === 'string' ? img : img?.url)).filter(Boolean)
    : raw.image
    ? [raw.image]
    : [];

  return {
    ...raw,
    image: images[0] || '',
    galleryImages: images,
    price: sellingPrice,
    mrp,
    discount,
    rating: Number(raw.ratings?.average ?? raw.rating ?? 0),
    ratings: raw.ratings || { average: 0, count: 0 },
    specs: Array.isArray(raw.specs) ? raw.specs : [],
    reviews: Array.isArray(raw.reviews) ? raw.reviews : [],
  };
}

function formatReviewDate(dateStr) {
  if (!dateStr) return 'Recently';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return 'Recently';
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function ProductDetail({ productId, onAddToCart, onBuyNow }) {
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const currentUserId = user?.id || user?._id || null;

  // Extract id from props or URL
  const activeId = useMemo(() => {
    if (productId) return productId;
    if (typeof window !== 'undefined') {
      const parts = window.location.pathname.split('/product/');
      if (parts[1]) {
        return parts[1].split('?')[0].split('#')[0];
      }
    }
    return '';
  }, [productId]);

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [relatedProducts, setRelatedProducts] = useState([]);

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [toast, setToast] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showInlineReviewForm, setShowInlineReviewForm] = useState(false);
  const [filterRating, setFilterRating] = useState('All');
  const [reviewsList, setReviewsList] = useState([]);
  const [ratingsState, setRatingsState] = useState({ average: 0, count: 0 });

  // New review form state
  const [newRating, setNewRating] = useState(5);
  const [newAuthor, setNewAuthor] = useState('');
  const [newCity, setNewCity] = useState('');
  const [newComment, setNewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const { isWishlisted, toggle } = useWishlist();
  const wishlisted = isWishlisted(product?._id);
  const reviewsRef = useRef(null);

  // Fetch product by ID from backend
  useEffect(() => {
    if (!activeId) {
      setLoading(false);
      setNotFound(true);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setNotFound(false);

    productApi
      .get(`/${activeId}`)
      .then((res) => {
        if (cancelled) return;
        const normalized = normalizeProduct(res.data?.product);
        if (!normalized) {
          setNotFound(true);
          setProduct(null);
          return;
        }
        setProduct(normalized);
        setReviewsList(normalized.reviews);
        setRatingsState(normalized.ratings);
        setActiveImageIndex(0);
        setQuantity(1);
        setShowInlineReviewForm(false);

        // Fetch related products in same category
        productApi
          .get('/', { params: { category: normalized.category, limit: 5 } })
          .then((relRes) => {
            if (cancelled) return;
            const list = Array.isArray(relRes.data?.data) ? relRes.data.data : [];
            setRelatedProducts(
              list.filter((p) => p._id !== normalized._id).slice(0, 4)
            );
          })
          .catch(() => {
            if (!cancelled) setRelatedProducts([]);
          });
      })
      .catch(() => {
        if (!cancelled) {
          setNotFound(true);
          setProduct(null);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    window.scrollTo({ top: 0, behavior: 'smooth' });
    return () => {
      cancelled = true;
    };
  }, [activeId]);

  const galleryImages = useMemo(() => {
    if (!product) return [];
    return product.galleryImages && product.galleryImages.length > 0
      ? product.galleryImages
      : product.image
      ? [product.image]
      : [];
  }, [product]);

  // Lock background scroll while Reviews slide-over drawer is open
  useEffect(() => {
    if (drawerOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [drawerOpen]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const handleWishlistToggle = () => {
    if (!product) return;
    toggle(product._id);
    showToast(wishlisted ? 'Removed from Wishlist' : 'Saved to Wishlist ♡');
  };

  const handleAddToCart = () => {
    if (!product) return;
    if (onAddToCart) {
      onAddToCart(product, quantity);
    } else {
      showToast(`${quantity} × ${product.title.slice(0, 24)}… added to cart`);
    }
  };

  const handleBuyNow = () => {
    if (!product) return;
    if (onBuyNow) {
      onBuyNow(product, quantity);
    } else if (onAddToCart) {
      onAddToCart(product, quantity);
    } else {
      showToast(`Proceeding to checkout with ${quantity} × ${product.title.slice(0, 24)}…`);
    }
  };

  const scrollToReviews = () => {
    if (reviewsRef.current) {
      reviewsRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!product || !newComment.trim()) return;

    if (!isAuthenticated) {
      showToast('Please sign in to submit a review');
      const redirect = encodeURIComponent(window.location.pathname);
      setTimeout(() => navigate(`/login?redirect=${redirect}`), 600);
      return;
    }

    setSubmittingReview(true);
    try {
      const payload = {
        rating: newRating,
        comment: newComment.trim(),
      };
      if (newAuthor.trim()) payload.name = newAuthor.trim();
      if (newCity.trim()) payload.city = newCity.trim();

      const res = await productApi.post(`/${product._id}/reviews`, payload);
      if (Array.isArray(res.data?.reviews)) {
        setReviewsList(res.data.reviews);
      }
      if (res.data?.ratings) {
        setRatingsState(res.data.ratings);
      }
      setNewAuthor('');
      setNewCity('');
      setNewComment('');
      setNewRating(5);
      setShowInlineReviewForm(false);
      showToast(
        res.status === 200
          ? 'Your review has been updated.'
          : 'Thank you! Your review has been published.'
      );
    } catch (err) {
      const msg =
        err.response?.data?.message || 'Unable to submit review. Please try again.';
      showToast(msg);
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    if (!product || !reviewId) return;
    try {
      const res = await productApi.delete(`/${product._id}/reviews/${reviewId}`);
      if (Array.isArray(res.data?.reviews)) {
        setReviewsList(res.data.reviews);
      }
      if (res.data?.ratings) {
        setRatingsState(res.data.ratings);
      }
      showToast('Review deleted.');
    } catch (err) {
      const msg = err.response?.data?.message || 'Unable to delete review.';
      showToast(msg);
    }
  };

  // Filtered reviews in drawer
  const drawerFilteredReviews = useMemo(() => {
    if (filterRating === 'All') return reviewsList;
    const num = parseInt(filterRating, 10);
    return reviewsList.filter((r) => Number(r.rating) === num);
  }, [filterRating, reviewsList]);

  const totalReviewsCount = Number(ratingsState?.count ?? reviewsList.length ?? 0);

  const averageRating = useMemo(() => {
    if (ratingsState?.average !== undefined) {
      return Number(ratingsState.average).toFixed(1);
    }
    if (reviewsList.length === 0) return '0.0';
    const avg =
      reviewsList.reduce((sum, r) => sum + Number(r.rating || 0), 0) /
      reviewsList.length;
    return avg.toFixed(1);
  }, [reviewsList, ratingsState]);

  const ratingBreakdown = useMemo(() => {
    const total = reviewsList.length || 1;
    return [5, 4, 3, 2, 1].map((star) => {
      const count = reviewsList.filter((r) => Number(r.rating) === star).length;
      return {
        star,
        pct: reviewsList.length === 0 ? 0 : Math.round((count / total) * 100),
      };
    });
  }, [reviewsList]);

  const categorySpecs = useMemo(() => {
    if (!product || !Array.isArray(product.specs)) return [];
    return product.specs
      .filter((s) => s && s.label && s.value)
      .map((s) => ({
        key: s.label,
        val: s.value,
      }));
  }, [product]);

  if (loading) {
    return (
      <div className={styles.detailPage}>
        <div className={styles.inner} style={{ padding: '48px 20px', textAlign: 'center', color: '#71717A' }}>
          Loading product details…
        </div>
      </div>
    );
  }

  if (notFound || !product) {
    return (
      <div className={styles.detailPage}>
        <div className={styles.inner} style={{ padding: '64px 20px', textAlign: 'center' }}>
          <h2 style={{ marginBottom: '12px' }}>Product not found</h2>
          <p style={{ color: '#71717A', marginBottom: '20px' }}>
            The product you are looking for may have been removed or is unavailable.
          </p>
          <a href="/products" style={{ color: '#C46210', fontWeight: 600 }}>
            ← Browse all products
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.detailPage}>
      {toast && <Toast message={toast} />}

      <div className={styles.inner}>
        {/* Breadcrumb */}
        <nav className={styles.breadcrumb} aria-label="Breadcrumb">
          <a href="/">Home</a>
          <span className={styles.crumbSep}>
            <ChevronRight size={13} strokeWidth={2} />
          </span>
          <a href="/products">Products</a>
          <span className={styles.crumbSep}>
            <ChevronRight size={13} strokeWidth={2} />
          </span>
          <a href={`/products?category=${product.category.toLowerCase().replace(/\s+/g, '-')}`}>
            {product.category}
          </a>
          <span className={styles.crumbSep}>
            <ChevronRight size={13} strokeWidth={2} />
          </span>
          <span className={styles.current}>{product.title}</span>
        </nav>

        {/* Above-the-Fold 2-Column Showcase */}
        <section className={styles.showcase}>
          {/* Left Gallery */}
          <div className={styles.galleryWrap}>
            <div className={styles.thumbnailStack} role="tablist" aria-label="Product thumbnails">
              {galleryImages.map((imgSrc, idx) => (
                <button
                  key={idx}
                  type="button"
                  role="tab"
                  aria-selected={activeImageIndex === idx}
                  className={`${styles.thumbBtn} ${
                    activeImageIndex === idx ? styles.thumbActive : ''
                  }`}
                  onClick={() => setActiveImageIndex(idx)}
                >
                  <img
                    src={imgSrc}
                    alt={`${product.title} view ${idx + 1}`}
                    onError={(e) => {
                      e.target.src = product.image;
                    }}
                  />
                </button>
              ))}
            </div>

            <div className={styles.studioStage}>
              {product.discount > 0 && (
                <span className={styles.discountBadge}>{product.discount}% OFF</span>
              )}
              <img
                src={galleryImages[activeImageIndex] || product.image}
                alt={product.title}
                className={styles.stageImage}
                onError={(e) => {
                  e.target.src = product.image;
                }}
              />
            </div>
          </div>

          {/* Right Purchase Panel */}
          <div className={styles.purchasePanel}>
            <div className={styles.panelTop}>
              <span className={styles.categoryEyebrow}>{product.category}</span>
              <button
                type="button"
                className={`${styles.wishlistBtn} ${wishlisted ? styles.wishlisted : ''}`}
                onClick={handleWishlistToggle}
                aria-label={wishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
              >
                <Heart
                  size={18}
                  strokeWidth={2}
                  fill={wishlisted ? '#E11D48' : 'none'}
                  stroke={wishlisted ? '#E11D48' : 'currentColor'}
                />
              </button>
            </div>

            <h1 className={styles.productTitle}>{product.title}</h1>

            <button
              type="button"
              className={styles.ratingLink}
              onClick={scrollToReviews}
            >
              <span className={styles.ratingStars}>★ {averageRating}</span>
              <span>·</span>
              <span className={styles.reviewCount}>
                {totalReviewsCount} Verified {totalReviewsCount === 1 ? 'Review' : 'Reviews'}
              </span>
            </button>

            {/* Price Block */}
            <div className={styles.priceBlock}>
              <div className={styles.priceRow}>
                <span className={styles.currentPrice}>
                  ₹{product.price.toLocaleString('en-IN')}
                </span>
                {product.mrp && product.mrp > product.price && (
                  <span className={styles.mrpPrice}>
                    ₹{product.mrp.toLocaleString('en-IN')}
                  </span>
                )}
                {product.discount > 0 && (
                  <span className={styles.saveBadge}>
                    SAVE {product.discount}%
                  </span>
                )}
              </div>
              <p className={styles.taxNotice}>Inclusive of all taxes & studio duties</p>
            </div>

            <p className={styles.description}>{product.description}</p>

            {/* Quantity Stepper & Stock */}
            <div className={styles.stockRow}>
              <div className={styles.stepper} aria-label="Select quantity">
                <button
                  type="button"
                  className={styles.stepBtn}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1}
                  aria-label="Decrease quantity"
                >
                  –
                </button>
                <span className={styles.stepValue}>{quantity}</span>
                <button
                  type="button"
                  className={styles.stepBtn}
                  onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                  disabled={quantity >= 10}
                  aria-label="Increase quantity"
                >
                  +
                </button>
              </div>

              <div className={styles.stockStatus}>
                <span className={styles.stockDot} />
                <span>
                  {product.stock > 0
                    ? 'In Stock · Ready to Ship'
                    : 'Currently Out of Stock'}
                </span>
              </div>
            </div>

            {/* Single-line Dual CTAs */}
            <div className={styles.ctaRow}>
              <button
                type="button"
                className={styles.addToCartBtn}
                onClick={handleAddToCart}
              >
                <ShoppingCart size={16} strokeWidth={2.2} />
                <span>Add to Cart</span>
              </button>
              <button
                type="button"
                className={styles.buyNowBtn}
                onClick={handleBuyNow}
              >
                <Zap size={16} strokeWidth={2.2} />
                <span>Buy Now</span>
              </button>
            </div>

            {/* 3-Column Assurance Bar */}
            <div className={styles.assuranceBar}>
              <div className={styles.assuranceItem}>
                <Truck size={18} strokeWidth={2} className={styles.assuranceIcon} />
                <div className={styles.assuranceText}>
                  <strong>Express Courier</strong>
                  <span>2–4 Day Delivery</span>
                </div>
              </div>
              <div className={styles.assuranceItem}>
                <RotateCcw size={18} strokeWidth={2} className={styles.assuranceIcon} />
                <div className={styles.assuranceText}>
                  <strong>7-Day Replacement</strong>
                  <span>Hassle-Free Returns</span>
                </div>
              </div>
              <div className={styles.assuranceItem}>
                <ShieldCheck size={18} strokeWidth={2} className={styles.assuranceIcon} />
                <div className={styles.assuranceText}>
                  <strong>1-Year Warranty</strong>
                  <span>Official Supernova Care</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Technical Specifications & Customer Reviews Section */}
        <section className={styles.detailsSection} ref={reviewsRef}>
          {/* Left Card: Technical Specifications */}
          <div className={styles.specsCard}>
            <h2 className={styles.sectionHeading}>Technical Specifications</h2>
            {categorySpecs.length > 0 ? (
              <div className={styles.specsTable}>
                {categorySpecs.map((spec, idx) => (
                  <div key={`${spec.key}-${idx}`} className={styles.specRow}>
                    <span className={styles.specKey}>{spec.key}</span>
                    <span className={styles.specVal}>{spec.val}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ color: '#71717A', fontSize: '14px', padding: '12px 0' }}>
                No technical specifications listed for this product.
              </p>
            )}
          </div>

          {/* Right Reviews Block */}
          <div className={styles.reviewsBlock}>
            <div className={styles.sectionHeading}>
              <span>Customer Reviews</span>
              <button
                type="button"
                className={styles.writeReviewBtn}
                onClick={() => setShowInlineReviewForm((prev) => !prev)}
              >
                {showInlineReviewForm ? 'Cancel' : 'Write a Review'}
              </button>
            </div>

            {showInlineReviewForm && (
              <form onSubmit={handleSubmitReview} className={`${styles.writeReviewForm} ${styles.inlineReviewForm}`}>
                <div className={styles.starRatingPicker}>
                  {[1, 2, 3, 4, 5].map((starVal) => (
                    <button
                      key={starVal}
                      type="button"
                      onClick={() => setNewRating(starVal)}
                      className={starVal <= newRating ? styles.starSelected : ''}
                      aria-label={`${starVal} star rating`}
                    >
                      ★
                    </button>
                  ))}
                  <span style={{ fontSize: '12.5px', color: '#71717A', marginLeft: '6px' }}>
                    {newRating} / 5 Stars
                  </span>
                </div>
                <input
                  type="text"
                  placeholder="Your Name (optional)"
                  className={styles.formInput}
                  value={newAuthor}
                  onChange={(e) => setNewAuthor(e.target.value)}
                />
                <input
                  type="text"
                  placeholder="Your City (optional)"
                  className={styles.formInput}
                  value={newCity}
                  onChange={(e) => setNewCity(e.target.value)}
                />
                <textarea
                  placeholder="Share your thoughts on this product..."
                  className={styles.formTextarea}
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  required
                />
                <button
                  type="submit"
                  className={styles.submitReviewBtn}
                  disabled={submittingReview || !newComment.trim()}
                >
                  {submittingReview ? 'Submitting…' : 'Submit Review'}
                </button>
              </form>
            )}

            {/* Rating Summary */}
            <div className={styles.ratingSummary}>
              <div className={styles.bigScore}>
                <span className={styles.bigNumber}>{averageRating}</span>
                <span className={styles.starsRow}>★★★★★</span>
                <span className={styles.scoreSub}>
                  Based on {totalReviewsCount} {totalReviewsCount === 1 ? 'review' : 'reviews'}
                </span>
              </div>

              <div className={styles.breakdownBars}>
                {ratingBreakdown.map((row) => (
                  <div key={row.star} className={styles.barRow}>
                    <span className={styles.barStar}>{row.star}★</span>
                    <div className={styles.barTrack}>
                      <div className={styles.barFill} style={{ width: `${row.pct}%` }} />
                    </div>
                    <span className={styles.barPct}>{row.pct}%</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Top 3 Verified Review Cards */}
            <div className={styles.reviewCardsList}>
              {reviewsList.length === 0 ? (
                <p style={{ color: '#71717A', fontSize: '14px', padding: '12px 0' }}>
                  No reviews yet. Be the first to review this product.
                </p>
              ) : (
                reviewsList.slice(0, 3).map((rev) => {
                  const revId = rev._id || rev.id;
                  const canDelete =
                    isAuthenticated &&
                    (user?.role === 'admin' ||
                      (currentUserId && String(rev.user) === String(currentUserId)));
                  return (
                    <div key={revId} className={styles.reviewCard}>
                      <div className={styles.reviewHeader}>
                        <div className={styles.reviewerInfo}>
                          <strong>{rev.name || rev.author || 'Customer'}</strong>
                          {(rev.verifiedPurchase || rev.verified) && (
                            <span className={styles.verifiedBadge}>
                              <CheckCircle2 size={11} strokeWidth={2.5} /> Verified Purchase
                            </span>
                          )}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span className={styles.reviewDate}>
                            {rev.city ? `${rev.city} · ` : ''}
                            {formatReviewDate(rev.createdAt)}
                          </span>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => handleDeleteReview(revId)}
                              aria-label="Delete review"
                              style={{
                                background: 'none',
                                border: 'none',
                                cursor: 'pointer',
                                color: '#71717A',
                                padding: '2px',
                              }}
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </div>
                      <div className={styles.reviewStars}>
                        {'★'.repeat(Number(rev.rating || 0))}
                        {'☆'.repeat(5 - Number(rev.rating || 0))}
                      </div>
                      <p className={styles.reviewText}>{rev.comment || rev.text}</p>
                    </div>
                  );
                })
              )}
            </div>

            <button
              type="button"
              className={styles.viewAllReviewsLink}
              onClick={() => setDrawerOpen(true)}
            >
              View All {totalReviewsCount} Reviews →
            </button>
          </div>
        </section>

        {/* Related Products: You May Also Like */}
        <section className={styles.relatedSection}>
          <h2 className={styles.relatedTitle}>You May Also Like</h2>
          <div className={styles.relatedGrid}>
            {relatedProducts.map((relProduct) => (
              <ProductCard
                key={relProduct._id}
                product={relProduct}
                onAddToCart={onAddToCart}
                onShowToast={showToast}
              />
            ))}
          </div>
        </section>
      </div>

      {/* Slide-over All Reviews Drawer */}
      {drawerOpen && (
        <>
          <div
            className={styles.drawerOverlay}
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <div className={styles.reviewsDrawer} role="dialog" aria-modal="true" aria-label="Customer reviews">
            <div className={styles.drawerHeader}>
              <h3>Reviews ({totalReviewsCount})</h3>
              <button
                type="button"
                className={styles.closeBtn}
                onClick={() => setDrawerOpen(false)}
                aria-label="Close reviews drawer"
              >
                <X size={16} strokeWidth={2} />
              </button>
            </div>

            <div className={styles.drawerBody}>
              {/* Star Rating Filter Pills */}
              <div className={styles.drawerFilterPills}>
                {['All', '5★', '4★', '3★'].map((pill) => (
                  <button
                    key={pill}
                    type="button"
                    className={`${styles.drawerFilterBtn} ${
                      filterRating === pill ? styles.active : ''
                    }`}
                    onClick={() => setFilterRating(pill)}
                  >
                    {pill}
                  </button>
                ))}
              </div>

              {/* Interactive Write a Review Form */}
              <form onSubmit={handleSubmitReview} className={styles.writeReviewForm}>
                <h4>Share Your Experience</h4>
                <div className={styles.starRatingPicker}>
                  {[1, 2, 3, 4, 5].map((starVal) => (
                    <button
                      key={starVal}
                      type="button"
                      onClick={() => setNewRating(starVal)}
                      className={starVal <= newRating ? styles.starSelected : ''}
                      aria-label={`${starVal} star rating`}
                    >
                      ★
                    </button>
                  ))}
                  <span style={{ fontSize: '13px', color: '#71717A', marginLeft: '6px' }}>
                    {newRating} / 5 Stars
                  </span>
                </div>
                <input
                  type="text"
                  placeholder="Your Name (optional)"
                  className={styles.formInput}
                  value={newAuthor}
                  onChange={(e) => setNewAuthor(e.target.value)}
                />
                <input
                  type="text"
                  placeholder="Your City (optional)"
                  className={styles.formInput}
                  value={newCity}
                  onChange={(e) => setNewCity(e.target.value)}
                />
                <textarea
                  placeholder="Write your honest studio review..."
                  className={styles.formTextarea}
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  required
                />
                <button
                  type="submit"
                  className={styles.submitReviewBtn}
                  disabled={submittingReview || !newComment.trim()}
                >
                  {submittingReview ? 'Submitting…' : 'Submit Verified Review'}
                </button>
              </form>

              {/* Reviews List */}
              <div className={styles.reviewCardsList}>
                {drawerFilteredReviews.length === 0 ? (
                  <p style={{ color: '#71717A', fontSize: '14px', padding: '12px 0' }}>
                    No reviews match this rating filter.
                  </p>
                ) : (
                  drawerFilteredReviews.map((rev) => {
                    const revId = rev._id || rev.id;
                    const canDelete =
                      isAuthenticated &&
                      (user?.role === 'admin' ||
                        (currentUserId && String(rev.user) === String(currentUserId)));
                    return (
                      <div key={revId} className={styles.reviewCard}>
                        <div className={styles.reviewHeader}>
                          <div className={styles.reviewerInfo}>
                            <strong>{rev.name || rev.author || 'Customer'}</strong>
                            {(rev.verifiedPurchase || rev.verified) && (
                              <span className={styles.verifiedBadge}>
                                <CheckCircle2 size={11} strokeWidth={2.5} /> Verified Purchase
                              </span>
                            )}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span className={styles.reviewDate}>
                              {rev.city ? `${rev.city} · ` : ''}
                              {formatReviewDate(rev.createdAt)}
                            </span>
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => handleDeleteReview(revId)}
                                aria-label="Delete review"
                                style={{
                                  background: 'none',
                                  border: 'none',
                                  cursor: 'pointer',
                                  color: '#71717A',
                                  padding: '2px',
                                }}
                              >
                                <Trash2 size={14} />
                              </button>
                            )}
                          </div>
                        </div>
                        <div className={styles.reviewStars}>
                          {'★'.repeat(Number(rev.rating || 0))}
                          {'☆'.repeat(5 - Number(rev.rating || 0))}
                        </div>
                        <p className={styles.reviewText}>{rev.comment || rev.text}</p>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
