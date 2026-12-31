import { useState, useEffect, useMemo } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import {
  ArrowLeft,
  MapPin,
  Heart,
  Plus,
  Trash2,
  Check,
  ShoppingBag,
  AlertCircle,
} from 'lucide-react';
import api from '../api/axios';
import { updateProfile } from '../store/slices/authSlice';
import { addToCart } from '../store/slices/cartSlice';
import { openCart } from '../store/slices/uiSlice';
import { useWishlist } from '../hooks/useStorefront';
import { mockProducts } from '../data/mockProducts';
import Toast from '../components/Toast/Toast';
import ConfirmModal from '../components/ConfirmModal/ConfirmModal';
import { navigate, goBack } from '../utils/navigation';
import styles from './DashboardView.module.scss';

export default function DashboardView({ type = 'addresses' }) {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const { wishlist, toggle } = useWishlist();

  const [toast, setToast] = useState('');
  const [deleteAddressId, setDeleteAddressId] = useState(null);
  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2400);
  };

  const isAddresses = type === 'addresses';

  /* ─────────────────────────────────────────────────────────────
     ADDRESSES STATE & HANDLERS (auth service API synced)
  ───────────────────────────────────────────────────────────── */
  const [addresses, setAddresses] = useState(() => {
    if (Array.isArray(user?.addresses)) {
      return user.addresses;
    }
    return [];
  });
  const [addrLoading, setAddrLoading] = useState(false);
  const [addrSubmitting, setAddrSubmitting] = useState(false);

  useEffect(() => {
    if (!isAddresses || !user || user.id?.startsWith('demo-')) return;
    let isMounted = true;
    setAddrLoading(true);
    api
      .get('/users/me/addresses')
      .then((res) => {
        if (!isMounted) return;
        const fetched = Array.isArray(res.data?.addresses) ? res.data.addresses : [];
        setAddresses(fetched);
        dispatch(updateProfile({ addresses: fetched }));
      })
      .catch((err) => {
        if (!isMounted) return;
        showToast(err?.response?.data?.message || 'Failed to load saved addresses');
      })
      .finally(() => {
        if (isMounted) setAddrLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, [isAddresses, user?.id, dispatch]);

  const [isAddingAddr, setIsAddingAddr] = useState(false);
  const [addrFullName, setAddrFullName] = useState('');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrState, setAddrState] = useState('');
  const [addrZip, setAddrZip] = useState('');
  const [addrCountry, setAddrCountry] = useState('France');
  const [addrIsDefault, setAddrIsDefault] = useState(false);
  const [addrError, setAddrError] = useState('');

  const handleAddAddress = async (e) => {
    e.preventDefault();
    if (addrSubmitting) return;
    setAddrError('');
    if (!addrStreet.trim() || !addrCity.trim() || !addrState.trim() || !addrZip.trim()) {
      setAddrError('Please fill in street, city, state, and postal code.');
      return;
    }

    const shouldSetDefault = addrIsDefault || addresses.length === 0;
    const payload = {
      fullName:
        addrFullName.trim() ||
        (user?.fullName
          ? `${user.fullName.firstName} ${user.fullName.lastName}`
          : 'Recipient'),
      street: addrStreet.trim(),
      city: addrCity.trim(),
      state: addrState.trim(),
      zip: addrZip.trim(),
      country: addrCountry.trim() || 'France',
      isDefault: shouldSetDefault,
    };

    setAddrSubmitting(true);
    try {
      const addRes = await api.post('/users/me/addresses', payload);
      const created = addRes.data?.address;
      let nextAddresses;

      if (shouldSetDefault && created?._id) {
        const patchRes = await api.patch(`/users/me/addresses/${created._id}`, { isDefault: true });
        nextAddresses = Array.isArray(patchRes.data?.addresses)
          ? patchRes.data.addresses
          : [...addresses.map((a) => ({ ...a, isDefault: false })), created];
      } else {
        const listRes = await api.get('/users/me/addresses');
        nextAddresses = Array.isArray(listRes.data?.addresses)
          ? listRes.data.addresses
          : created
            ? [...addresses, created]
            : addresses;
      }

      setAddresses(nextAddresses);
      dispatch(updateProfile({ addresses: nextAddresses }));
      setIsAddingAddr(false);
      setAddrStreet('');
      setAddrCity('');
      setAddrState('');
      setAddrZip('');
      setAddrFullName('');
      setAddrIsDefault(false);
      showToast('Delivery address saved successfully');
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.errors?.[0]?.msg ||
        'Could not save delivery address.';
      setAddrError(msg);
      showToast(msg);
    } finally {
      setAddrSubmitting(false);
    }
  };

  const handleSetDefaultAddress = async (id) => {
    if (addrSubmitting) return;
    setAddrSubmitting(true);
    try {
      const res = await api.patch(`/users/me/addresses/${id}`, { isDefault: true });
      const updated = Array.isArray(res.data?.addresses) ? res.data.addresses : addresses;
      setAddresses(updated);
      dispatch(updateProfile({ addresses: updated }));
      showToast('Primary delivery address updated');
    } catch (err) {
      showToast(err?.response?.data?.message || 'Failed to update default address');
    } finally {
      setAddrSubmitting(false);
    }
  };

  const handleDeleteAddress = (id) => {
    setDeleteAddressId(id);
  };

  const confirmDeleteAddress = async () => {
    if (!deleteAddressId || addrSubmitting) return;
    const id = deleteAddressId;
    setDeleteAddressId(null);
    setAddrSubmitting(true);
    try {
      const res = await api.delete(`/users/me/addresses/${id}`);
      const updated = Array.isArray(res.data?.addresses) ? res.data.addresses : [];
      setAddresses(updated);
      dispatch(updateProfile({ addresses: updated }));
      showToast('Delivery address removed');
    } catch (err) {
      showToast(err?.response?.data?.message || 'Failed to remove address');
    } finally {
      setAddrSubmitting(false);
    }
  };

  /* ─────────────────────────────────────────────────────────────
     WISHLIST STATE & HANDLERS
  ───────────────────────────────────────────────────────────── */
  const wishlistedProducts = useMemo(() => {
    return wishlist
      .map((id) => mockProducts.find((p) => p._id === id))
      .filter(Boolean);
  }, [wishlist]);

  const handleMoveToCart = (product) => {
    dispatch(addToCart({ product, qty: 1 }));
    toggle(product._id);
    dispatch(openCart());
    showToast(`${product.title.slice(0, 24)}… moved to cart`);
  };

  const handleRemoveFromWishlist = (product) => {
    toggle(product._id);
    showToast(`${product.title.slice(0, 24)}… removed from wishlist`);
  };

  const handleAddSampleWishlist = () => {
    ['p001', 'p002', 'p004'].forEach((id) => {
      if (!wishlist.includes(id)) {
        toggle(id);
      }
    });
    showToast('Curated archive samples added to wishlist');
  };

  return (
    <div
      style={{
        maxWidth: 1200,
        margin: '0 auto',
        padding: '24px 16px 56px',
        minHeight: '70vh',
        boxSizing: 'border-box',
      }}
    >
      <button
        onClick={() => goBack('/')}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          background: 'none',
          border: 'none',
          color: '#57534E',
          fontSize: 13,
          fontWeight: 600,
          cursor: 'pointer',
          padding: 0,
          marginBottom: 16,
        }}
      >
        <ArrowLeft size={15} /> Back
      </button>

      {/* ─────────────────────────────────────────────────────────────
          1. SAVED ADDRESSES SECTION
      ───────────────────────────────────────────────────────────── */}
      {isAddresses ? (
        <div>
          {/* Clean, Lightweight Editorial Header Row */}
          <div className={styles.addressesHeaderRow}>
            <div>
              <h1
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 24,
                  fontWeight: 700,
                  letterSpacing: '-0.025em',
                  color: 'var(--text-primary)',
                  margin: '0 0 4px',
                }}
              >
                Saved Addresses
              </h1>
              <p style={{ fontSize: 13.5, color: '#57534E', margin: 0 }}>
                Manage your shipping addresses for faster checkout.
              </p>
            </div>

            <button
              type="button"
              className={styles.addAddressBtn}
              onClick={() => {
                setIsAddingAddr((prev) => !prev);
                setAddrError('');
              }}
            >
              {isAddingAddr ? 'Cancel' : <><Plus size={15} /> Add New Address</>}
            </button>
          </div>

          {/* Add Address Form Accordion */}
          {isAddingAddr && (
            <div
              style={{
                background: '#FFFFFF',
                border: '1.5px solid #E6E1D6',
                borderRadius: 20,
                padding: '28px 32px',
                marginBottom: 32,
                boxShadow: '0 8px 30px rgba(24, 24, 27, 0.06)',
              }}
            >
              <h3
                style={{
                  fontFamily: 'var(--font-body)',
                  fontSize: 17,
                  fontWeight: 700,
                  color: 'var(--text-primary)',
                  margin: '0 0 16px',
                }}
              >
                Add New Delivery Location
              </h3>

              {addrError && (
                <div
                  style={{
                    background: '#FEF2F2',
                    border: '1px solid #FCA5A5',
                    color: '#B91C1C',
                    padding: '10px 14px',
                    borderRadius: 10,
                    fontSize: 13,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    marginBottom: 16,
                  }}
                >
                  <AlertCircle size={15} />
                  <span>{addrError}</span>
                </div>
              )}

              <form onSubmit={handleAddAddress}>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                    gap: 16,
                    marginBottom: 16,
                  }}
                >
                  <div>
                    <label
                      style={{
                        display: 'block',
                        fontSize: 11,
                        fontWeight: 700,
                        letterSpacing: '0.06em',
                        color: '#57534E',
                        marginBottom: 6,
                        textTransform: 'uppercase',
                      }}
                    >
                      Recipient Name
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Elena Rostova"
                      value={addrFullName}
                      onChange={(e) => setAddrFullName(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '11px 14px',
                        borderRadius: 10,
                        border: '1px solid #E6E1D6',
                        fontSize: 13.5,
                        background: '#FAF8F5',
                        boxSizing: 'border-box',
                        outline: 'none',
                      }}
                    />
                  </div>

                  <div>
                    <label
                      style={{
                        display: 'block',
                        fontSize: 11,
                        fontWeight: 700,
                        letterSpacing: '0.06em',
                        color: '#57534E',
                        marginBottom: 6,
                        textTransform: 'uppercase',
                      }}
                    >
                      Street Address *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 42 Avenue Montaigne"
                      value={addrStreet}
                      onChange={(e) => setAddrStreet(e.target.value)}
                      required
                      style={{
                        width: '100%',
                        padding: '11px 14px',
                        borderRadius: 10,
                        border: '1px solid #E6E1D6',
                        fontSize: 13.5,
                        background: '#FAF8F5',
                        boxSizing: 'border-box',
                        outline: 'none',
                      }}
                    />
                  </div>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                    gap: 16,
                    marginBottom: 20,
                  }}
                >
                  <div>
                    <label
                      style={{
                        display: 'block',
                        fontSize: 11,
                        fontWeight: 700,
                        letterSpacing: '0.06em',
                        color: '#57534E',
                        marginBottom: 6,
                        textTransform: 'uppercase',
                      }}
                    >
                      City *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Paris"
                      value={addrCity}
                      onChange={(e) => setAddrCity(e.target.value)}
                      required
                      style={{
                        width: '100%',
                        padding: '11px 14px',
                        borderRadius: 10,
                        border: '1px solid #E6E1D6',
                        fontSize: 13.5,
                        background: '#FAF8F5',
                        boxSizing: 'border-box',
                        outline: 'none',
                      }}
                    />
                  </div>

                  <div>
                    <label
                      style={{
                        display: 'block',
                        fontSize: 11,
                        fontWeight: 700,
                        letterSpacing: '0.06em',
                        color: '#57534E',
                        marginBottom: 6,
                        textTransform: 'uppercase',
                      }}
                    >
                      State / Province *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Île-de-France"
                      value={addrState}
                      onChange={(e) => setAddrState(e.target.value)}
                      required
                      style={{
                        width: '100%',
                        padding: '11px 14px',
                        borderRadius: 10,
                        border: '1px solid #E6E1D6',
                        fontSize: 13.5,
                        background: '#FAF8F5',
                        boxSizing: 'border-box',
                        outline: 'none',
                      }}
                    />
                  </div>

                  <div>
                    <label
                      style={{
                        display: 'block',
                        fontSize: 11,
                        fontWeight: 700,
                        letterSpacing: '0.06em',
                        color: '#57534E',
                        marginBottom: 6,
                        textTransform: 'uppercase',
                      }}
                    >
                      Postal Code / PIN *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 75008"
                      value={addrZip}
                      onChange={(e) => setAddrZip(e.target.value)}
                      required
                      style={{
                        width: '100%',
                        padding: '11px 14px',
                        borderRadius: 10,
                        border: '1px solid #E6E1D6',
                        fontSize: 13.5,
                        background: '#FAF8F5',
                        boxSizing: 'border-box',
                        outline: 'none',
                      }}
                    />
                  </div>

                  <div>
                    <label
                      style={{
                        display: 'block',
                        fontSize: 11,
                        fontWeight: 700,
                        letterSpacing: '0.06em',
                        color: '#57534E',
                        marginBottom: 6,
                        textTransform: 'uppercase',
                      }}
                    >
                      Country
                    </label>
                    <select
                      value={addrCountry}
                      onChange={(e) => setAddrCountry(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '11px 14px',
                        borderRadius: 10,
                        border: '1px solid #E6E1D6',
                        fontSize: 13.5,
                        background: '#FAF8F5',
                        boxSizing: 'border-box',
                        outline: 'none',
                      }}
                    >
                      <option value="France">France</option>
                      <option value="United Kingdom">United Kingdom</option>
                      <option value="India">India</option>
                      <option value="United States">United States</option>
                      <option value="Germany">Germany</option>
                      <option value="Japan">Japan</option>
                      <option value="Italy">Italy</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
                  <input
                    type="checkbox"
                    id="setAsDefault"
                    checked={addrIsDefault}
                    onChange={(e) => setAddrIsDefault(e.target.checked)}
                    style={{ accentColor: '#C46210', width: 16, height: 16, cursor: 'pointer' }}
                  />
                  <label htmlFor="setAsDefault" style={{ fontSize: 13, color: '#18181B', cursor: 'pointer' }}>
                    Set as primary default shipping address
                  </label>
                </div>

                <div style={{ display: 'flex', gap: 12 }}>
                  <button
                    type="submit"
                    disabled={addrSubmitting}
                    style={{
                      padding: '10px 22px',
                      background: 'var(--accent-primary)',
                      color: '#FFFFFF',
                      border: 'none',
                      borderRadius: 10,
                      fontSize: 13,
                      fontWeight: 600,
                      cursor: addrSubmitting ? 'not-allowed' : 'pointer',
                      opacity: addrSubmitting ? 0.7 : 1,
                    }}
                  >
                    {addrSubmitting ? 'Saving...' : 'Save Address'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsAddingAddr(false)}
                    style={{
                      padding: '11px 20px',
                      background: '#FAF8F5',
                      border: '1px solid #E6E1D6',
                      borderRadius: 9999,
                      fontSize: 13,
                      fontWeight: 600,
                      color: '#57534E',
                      cursor: 'pointer',
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Address Cards Grid */}
          {addrLoading && addresses.length === 0 ? (
            <div
              style={{
                background: '#FFFFFF',
                border: '1px solid #E6E1D6',
                borderRadius: 20,
                padding: '48px 32px',
                textAlign: 'center',
                color: '#57534E',
                fontSize: 14,
                fontWeight: 600,
              }}
            >
              Loading saved addresses...
            </div>
          ) : addresses.length === 0 ? (
            <div
              style={{
                background: '#FFFFFF',
                border: '1px solid #E6E1D6',
                borderRadius: 20,
                padding: '48px 32px',
                textAlign: 'center',
              }}
            >
              <MapPin size={36} color="#A1A1AA" style={{ marginBottom: 14 }} />
              <h3 style={{ fontSize: 18, fontWeight: 700, color: '#18181B', margin: '0 0 6px' }}>
                No saved delivery addresses
              </h3>
              <p style={{ fontSize: 13.5, color: '#57534E', margin: '0 0 20px' }}>
                Add your verified shipping destination to expedite express dispatch.
              </p>
              <button
                onClick={() => setIsAddingAddr(true)}
                className={styles.addAddressBtn}
              >
                + Add Address
              </button>
            </div>
          ) : (
            <div className={styles.addressesGrid}>
              {addresses.map((addr) => (
                <div
                  key={addr._id}
                  className={`${styles.addressCard} ${addr.isDefault ? styles.addressCardDefault : ''}`}
                >
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: 10,
                        gap: 8,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span className={styles.addressIconBadge}>
                          <MapPin size={15} />
                        </span>
                        <span style={{ fontWeight: 700, fontSize: 14.5, color: 'var(--text-primary)' }}>
                          {addr.fullName || 'Primary Residence'}
                        </span>
                      </div>

                      {addr.isDefault && (
                        <span className={styles.defaultPill}>
                          ● Default
                        </span>
                      )}
                    </div>

                    <div style={{ fontSize: 13, color: '#57534E', lineHeight: 1.5, marginBottom: 14 }}>
                      <div>{addr.street}</div>
                      <div>
                        {addr.city}, {addr.state} {addr.zip || addr.pincode}
                      </div>
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginTop: 2 }}>
                        {addr.country || 'France'}
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      borderTop: '1px solid #F2EFE9',
                      paddingTop: 10,
                    }}
                  >
                    {!addr.isDefault ? (
                      <button
                        onClick={() => handleSetDefaultAddress(addr._id)}
                        style={{
                          background: '#FAF8F5',
                          border: '1px solid #E6E1D6',
                          borderRadius: 9999,
                          fontSize: 12,
                          fontWeight: 600,
                          color: '#18181B',
                          padding: '6px 14px',
                          cursor: 'pointer',
                        }}
                      >
                        Set as Default
                      </button>
                    ) : (
                      <span style={{ fontSize: 12, color: '#059669', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Check size={14} /> Active Shipping Target
                      </span>
                    )}

                    <button
                      onClick={() => handleDeleteAddress(addr._id)}
                      style={{
                        marginLeft: 'auto',
                        background: 'none',
                        border: 'none',
                        color: '#A1A1AA',
                        cursor: 'pointer',
                        padding: 6,
                        borderRadius: 6,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'color 0.15s ease',
                      }}
                      title="Remove address"
                      onMouseEnter={(e) => (e.currentTarget.style.color = '#E11D48')}
                      onMouseLeave={(e) => (e.currentTarget.style.color = '#A1A1AA')}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* ─────────────────────────────────────────────────────────────
           2. WISHLIST SECTION
        ───────────────────────────────────────────────────────────── */
        <div>
          {/* Clean, Natural Header Row */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              marginBottom: 32,
              flexWrap: 'wrap',
              gap: 16,
            }}
          >
            <div>
              <h1
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 28,
                  fontWeight: 700,
                  letterSpacing: '-0.025em',
                  color: 'var(--text-primary)',
                  margin: '0 0 6px',
                }}
              >
                My Wishlist
              </h1>
              <p style={{ fontSize: 14, color: '#57534E', margin: 0 }}>
                Items you've saved for later ({wishlistedProducts.length} item{wishlistedProducts.length === 1 ? '' : 's'})
              </p>
            </div>

            <button
              onClick={() => navigate('/products')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '10px 20px',
                background: 'transparent',
                border: '1.5px solid #18181B',
                color: '#18181B',
                borderRadius: 9999,
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = '#18181B';
                e.currentTarget.style.color = '#FFFFFF';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'transparent';
                e.currentTarget.style.color = '#18181B';
              }}
            >
              Browse Products &rarr;
            </button>
          </div>

          {/* Wishlist Product Grid */}
          {wishlistedProducts.length === 0 ? (
            <div
              style={{
                background: '#FFFFFF',
                border: '1px solid #E6E1D6',
                borderRadius: 20,
                padding: '64px 32px',
                textAlign: 'center',
              }}
            >
              <Heart size={40} color="#A1A1AA" style={{ marginBottom: 16 }} />
              <h3 style={{ fontSize: 18, fontWeight: 700, color: '#18181B', margin: '0 0 8px' }}>
                Your wishlist is empty
              </h3>
              <p style={{ fontSize: 14, color: '#57534E', margin: '0 auto 24px', maxWidth: 440, lineHeight: 1.5 }}>
                Explore our catalog and save items you'd like to purchase later.
              </p>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 12 }}>
                <button
                  onClick={() => navigate('/products')}
                  style={{
                    padding: '10px 22px',
                    background: 'var(--accent-primary)',
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: 10,
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Browse Products
                </button>
              </div>
            </div>
          ) : (
            <div className={styles.wishlistGrid}>
              {wishlistedProducts.map((prod) => (
                <div key={prod._id} className={styles.wishlistCard}>
                  {/* Image container */}
                  <div className={styles.wishlistImgWrap}>
                    <img
                      src={prod.image}
                      alt={prod.title}
                      className={styles.wishlistImg}
                      onClick={() => navigate(`/product/${prod._id}`)}
                    />
                    <span className={styles.wishlistDiscountBadge}>
                      {prod.discount}% OFF
                    </span>
                    <span className={styles.wishlistCatBadge}>
                      {prod.category}
                    </span>
                  </div>

                  {/* Body details */}
                  <div className={styles.wishlistBody}>
                    <div className={styles.wishlistRatingRow}>
                      <span>★</span>
                      <span className={styles.wishlistRatingVal}>{prod.rating}</span>
                      <span className={styles.wishlistReviewCount}>({prod.reviewCount})</span>
                    </div>

                    <h4
                      className={styles.wishlistTitle}
                      onClick={() => navigate(`/product/${prod._id}`)}
                    >
                      {prod.title}
                    </h4>

                    <div className={styles.wishlistPriceRow}>
                      <span className={styles.wishlistPrice}>
                        ₹{prod.price.toLocaleString('en-IN')}
                      </span>
                      <span className={styles.wishlistMrp}>
                        ₹{prod.mrp.toLocaleString('en-IN')}
                      </span>
                    </div>

                    {/* Action buttons: Move to Cart & Remove */}
                    <div className={styles.wishlistActions}>
                      <button
                        onClick={() => handleMoveToCart(prod)}
                        className={styles.moveToCartBtn}
                      >
                        <ShoppingBag size={13} /> Move to Cart
                      </button>

                      <button
                        onClick={() => handleRemoveFromWishlist(prod)}
                        className={styles.removeWishBtn}
                        title="Remove from Wishlist"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {toast && <Toast message={toast} />}

      {/* ── Reusable Classy Minimalist ConfirmModal ── */}
      <ConfirmModal
        isOpen={Boolean(deleteAddressId)}
        title="Delete Saved Address?"
        description="Are you sure you want to remove this delivery address from your profile?"
        confirmText="Delete"
        cancelText="Cancel"
        confirmVariant="danger"
        onConfirm={confirmDeleteAddress}
        onCancel={() => setDeleteAddressId(null)}
      />
    </div>
  );
}
