import { useState, useEffect, useRef, useCallback } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import {
  User,
  MapPin,
  Package,
  Heart,
  ShoppingBag,
  LifeBuoy,
} from 'lucide-react';
import { updateProfile } from '../store/slices/authSlice';
import api from '../api/axios';
import { navigate } from '../utils/navigation';
import Toast from '../components/Toast/Toast';
import InfoModal from '../components/InfoModal/InfoModal';
import styles from './ProfilePage.module.scss';

const SUPPORT_SECTIONS = [
  {
    icon: 'mail',
    heading: 'Customer Support',
    body: 'Email support@supernova.design or call +91 22 4890 1200 (Mon–Sat, 9 AM – 8 PM IST).',
  },
  {
    icon: 'truck',
    heading: 'Order & Delivery Help',
    body: 'Track active shipments anytime from My Orders or request a 14-day return.',
  },
];

function getSavedDetails(userId) {
  try {
    const raw = localStorage.getItem(`supernova_profile_details_${userId || 'guest'}`);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export default function ProfilePage() {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth?.user);
  const authLoading = useSelector((state) => state.auth?.loading ?? false);

  useEffect(() => {
    if (!user) {
      navigate('/login?redirect=/profile');
    }
  }, [user]);

  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [supportOpen, setSupportOpen] = useState(false);
  const fullNameInputRef = useRef(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [cityState, setCityState] = useState('');
  const [streetAddress, setStreetAddress] = useState('');
  const [pincode, setPincode] = useState('');
  const [landmark, setLandmark] = useState('');

  const syncFieldsFromUser = useCallback(() => {
    if (!user) return;
    const saved = getSavedDetails(user.id || user._id);
    const derivedName = user.fullName
      ? `${user.fullName.firstName || ''} ${user.fullName.lastName || ''}`.trim()
      : user.username || '';

    setFullName(saved.fullName || derivedName);
    setEmail(saved.email || user.email || '');
    setPhone(saved.phone || user.phone || '+91 98201 44521');
    setCityState(saved.cityState || 'Mumbai, Maharashtra');
    setStreetAddress(saved.streetAddress || '42 Kala Ghoda, Fort');
    setPincode(saved.pincode || '400001');
    setLandmark(saved.landmark || 'Near Jehangir Art Gallery');
  }, [user]);

  useEffect(() => {
    syncFieldsFromUser();
  }, [syncFieldsFromUser]);

  const handleStartEdit = () => {
    setIsEditing(true);
    requestAnimationFrame(() => {
      fullNameInputRef.current?.focus();
    });
  };

  const handleCancelEdit = () => {
    syncFieldsFromUser();
    setIsEditing(false);
  };

  const showToast = (msg) => {
    setToastMessage(msg);
  };

  const handleSave = async (e) => {
    e?.preventDefault();
    setIsSaving(true);

    const parts = fullName.trim().split(/\s+/).filter(Boolean);
    const firstName = parts[0] || user?.username || 'Member';
    const lastName = parts.slice(1).join(' ');

    const updatedUser = {
      ...user,
      fullName: { firstName, lastName },
      email: email.trim(),
    };

    if (typeof updateUserProfile === 'function') {
      dispatch(updateProfile(updatedUser));
    } else {
      try {
        localStorage.setItem('supernova_auth_user', JSON.stringify(updatedUser));
      } catch {
        // ignore
      }
    }

    try {
      localStorage.setItem(
        `supernova_profile_details_${user?.id || user?._id || 'guest'}`,
        JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          cityState: cityState.trim(),
          streetAddress: streetAddress.trim(),
          pincode: pincode.trim(),
          landmark: landmark.trim(),
        })
      );
    } catch {
      // ignore
    }

    api
      .patch('/users/me', {
        fullName: { firstName, lastName },
        email: email.trim(),
      })
      .catch(() => {
        // Non-blocking fallback for local/demo mode
      });

    setIsSaving(false);
    setIsEditing(false);
    showToast('Profile updated');
  };

  if (authLoading || !user) {
    return (
      <div className={styles.page} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <span style={{ color: '#57534E', fontSize: 14, fontWeight: 600 }}>Loading profile...</span>
      </div>
    );
  }

  const monogram =
    fullName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0])
      .join('')
      .toUpperCase() ||
    (user.username || 'U')[0].toUpperCase();

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <header className={styles.header}>
          <span className={styles.eyebrow}>MY ACCOUNT</span>
          <h1 className={styles.title}>Profile</h1>
          <p className={styles.subtitle}>
            Manage your personal details and saved delivery address.
          </p>
        </header>

        <div className={styles.grid}>
          {/* Left Card (~65%): Profile Details & Delivery Address */}
          <form className={styles.card} onSubmit={handleSave}>
            <div className={styles.identityRow}>
              <div className={styles.identityLeft}>
                <div className={styles.monogram}>{monogram}</div>
                <div className={styles.identityMeta}>
                  <h2 className={styles.identityName}>{fullName || user.username || 'Member'}</h2>
                  <p className={styles.identitySub}>
                    {email || `@${user.username || 'member'}`} &middot; Supernova Member
                  </p>
                </div>
              </div>

              {isEditing ? (
                <div className={styles.headerActions}>
                  <button
                    type="button"
                    className={styles.cancelBtn}
                    onClick={handleCancelEdit}
                    disabled={isSaving}
                  >
                    Cancel
                  </button>
                  <button type="submit" className={styles.saveBtn} disabled={isSaving}>
                    {isSaving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className={styles.editBtn}
                  onClick={handleStartEdit}
                >
                  Edit Profile
                </button>
              )}
            </div>

            {/* Personal Details */}
            <div className={styles.sectionBlock}>
              <div className={styles.sectionHead}>
                <span className={styles.peachIconBox}>
                  <User size={17} strokeWidth={2} />
                </span>
                <h3 className={styles.sectionTitle}>Personal Details</h3>
              </div>

              <div className={styles.fieldsGrid}>
                <div>
                  <label className={styles.fieldLabel} htmlFor="profile-fullname">
                    Full Name
                  </label>
                  <input
                    ref={fullNameInputRef}
                    id="profile-fullname"
                    type="text"
                    className={styles.fieldInput}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    readOnly={!isEditing}
                    required
                  />
                </div>

                <div>
                  <label className={styles.fieldLabel} htmlFor="profile-email">
                    Email
                  </label>
                  <input
                    id="profile-email"
                    type="email"
                    className={styles.fieldInput}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    readOnly={!isEditing}
                    required
                  />
                </div>

                <div>
                  <label className={styles.fieldLabel} htmlFor="profile-phone">
                    Phone Number
                  </label>
                  <input
                    id="profile-phone"
                    type="tel"
                    className={styles.fieldInput}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    readOnly={!isEditing}
                  />
                </div>

                <div>
                  <label className={styles.fieldLabel} htmlFor="profile-city">
                    City / State
                  </label>
                  <input
                    id="profile-city"
                    type="text"
                    className={styles.fieldInput}
                    value={cityState}
                    onChange={(e) => setCityState(e.target.value)}
                    readOnly={!isEditing}
                  />
                </div>
              </div>
            </div>

            {/* Delivery Address */}
            <div className={styles.sectionBlock}>
              <div className={styles.sectionHead}>
                <span className={styles.peachIconBox}>
                  <MapPin size={17} strokeWidth={2} />
                </span>
                <h3 className={styles.sectionTitle}>Delivery Address</h3>
              </div>

              <div className={styles.fieldsGrid}>
                <div className={styles.fieldFull}>
                  <label className={styles.fieldLabel} htmlFor="profile-street">
                    Street / Area Address
                  </label>
                  <input
                    id="profile-street"
                    type="text"
                    className={styles.fieldInput}
                    value={streetAddress}
                    onChange={(e) => setStreetAddress(e.target.value)}
                    readOnly={!isEditing}
                  />
                </div>

                <div>
                  <label className={styles.fieldLabel} htmlFor="profile-pincode">
                    Pincode
                  </label>
                  <input
                    id="profile-pincode"
                    type="text"
                    className={styles.fieldInput}
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    readOnly={!isEditing}
                  />
                </div>

                <div>
                  <label className={styles.fieldLabel} htmlFor="profile-landmark">
                    Landmark
                  </label>
                  <input
                    id="profile-landmark"
                    type="text"
                    className={styles.fieldInput}
                    value={landmark}
                    onChange={(e) => setLandmark(e.target.value)}
                    readOnly={!isEditing}
                  />
                </div>
              </div>
            </div>
          </form>

          {/* Right Card (~35%): Quick Access 2x2 Grid */}
          <aside className={styles.card}>
            <h2 className={styles.quickTitle}>Quick Access</h2>
            <div className={styles.quickGrid}>
              <button
                type="button"
                className={styles.quickTile}
                onClick={() => navigate('/orders')}
              >
                <span className={styles.peachIconBox}>
                  <Package size={17} strokeWidth={2} />
                </span>
                <span className={styles.quickLabel}>My Orders</span>
              </button>

              <button
                type="button"
                className={styles.quickTile}
                onClick={() => navigate('/wishlist')}
              >
                <span className={styles.peachIconBox}>
                  <Heart size={17} strokeWidth={2} />
                </span>
                <span className={styles.quickLabel}>Wishlist</span>
              </button>

              <button
                type="button"
                className={styles.quickTile}
                onClick={() => {
                  if (typeof window !== 'undefined') {
                    window.dispatchEvent(new CustomEvent('supernova:open-cart'));
                  }
                }}
              >
                <span className={styles.peachIconBox}>
                  <ShoppingBag size={17} strokeWidth={2} />
                </span>
                <span className={styles.quickLabel}>My Bag</span>
              </button>

              <button
                type="button"
                className={styles.quickTile}
                onClick={() => setSupportOpen(true)}
              >
                <span className={styles.peachIconBox}>
                  <LifeBuoy size={17} strokeWidth={2} />
                </span>
                <span className={styles.quickLabel}>Support</span>
              </button>
            </div>
          </aside>
        </div>
      </div>

      <InfoModal
        isOpen={supportOpen}
        title="Client Concierge"
        subtitle="Supernova Support"
        sections={SUPPORT_SECTIONS}
        onClose={() => setSupportOpen(false)}
      />

      {toastMessage && <Toast message={toastMessage} onClose={() => setToastMessage('')} />}
    </div>
  );
}
