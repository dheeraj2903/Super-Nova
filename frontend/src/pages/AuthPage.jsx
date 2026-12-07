import { useState, useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { Eye, EyeOff, ArrowLeft, AlertCircle, Lock, ShieldCheck, Zap } from 'lucide-react';
import api from '../api/axios';
import { loginSuccess, DEMO_ACCOUNTS, getRedirectPath } from '../store/slices/authSlice';
import { navigate } from '../utils/navigation';
import BrandLogo from '../components/BrandLogo';
import InfoModal from '../components/InfoModal/InfoModal';
import styles from './AuthPage.module.scss';

const AUTH_INFO_CONTENT = {
  terms: {
    title: 'Terms of Service',
    subtitle: 'Supernova Platform Agreement',
    sections: [
      { heading: 'Account & Usage', body: 'By creating an account, you agree to provide accurate contact details and use the storefront for lawful purchases or authorized merchant listings.' },
      { heading: 'Orders & Returns', body: 'Eligible items may be returned within 14 days of delivery in original condition.' },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    subtitle: 'How we protect your data',
    sections: [
      { heading: 'Data Minimization', body: 'We collect only the profile, shipping, and order details required to fulfill your purchases and secure your account.' },
      { heading: 'Security', body: 'Authentication uses HTTP-only cookies and encrypted payment processing via Razorpay.' },
    ],
  },
  forgot: {
    title: 'Reset Your Password',
    subtitle: 'Account Recovery',
    sections: [
      { heading: 'Self-Service Recovery', body: 'Password reset emails are dispatched to your registered address. If you are using a demo session, click one of the instant Demo Account buttons below.' },
      { heading: 'Need Help?', body: 'Contact support@supernova.design from your registered email for manual verification.' },
    ],
  },
};

export default function AuthPage({ initialMode = 'login' }) {
  const dispatch = useDispatch();

  const register = async ({ firstName, lastName, username, email, password, role = 'user' }) => {
    const payload = { username, email, password, fullName: { firstName, lastName }, role };
    try {
      const res = await api.post('/register', payload);
      const registeredUser = res.data?.user || {
        id: 'usr_' + Date.now(),
        username,
        email,
        fullName: { firstName, lastName },
        role,
        addresses: [],
      };
      dispatch(loginSuccess(registeredUser));
      navigate(getRedirectPath(registeredUser.role));
      return { success: true, user: registeredUser };
    } catch (err) {
      throw new Error(err.response?.data?.message || err.message || 'Registration failed');
    }
  };

  const login = async ({ identifier, password }) => {
    const isEmail = identifier.includes('@');
    const payload = isEmail ? { email: identifier, password } : { username: identifier, password };
    try {
      const res = await api.post('/login', payload);
      const loggedInUser = res.data?.user;
      if (!loggedInUser) throw new Error('No user data returned');
      dispatch(loginSuccess(loggedInUser));
      navigate(getRedirectPath(loggedInUser.role));
      return { success: true, user: loggedInUser };
    } catch (err) {
      throw new Error(err.response?.data?.message || err.message || 'Invalid credentials');
    }
  };

  const loginDemo = (demoRole = 'user') => {
    const demoUser = DEMO_ACCOUNTS[demoRole] || DEMO_ACCOUNTS.user;
    dispatch(loginSuccess(demoUser));
    navigate(getRedirectPath(demoUser.role));
    return demoUser;
  };

  // Mode: 'login' or 'signup'
  const [mode, setMode] = useState(initialMode);

  // Role: defaults to 'user' unless explicitly passed in query string (?role=seller or ?tab=seller) or path is /sell
  const [role, setRole] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('role') === 'seller' || params.get('tab') === 'seller' || window.location.pathname === '/sell') {
        return 'seller';
      }
    }
    return 'user';
  });

  // Listen to URL search and path changes if updated externally
  useEffect(() => {
    const syncState = () => {
      if (typeof window !== 'undefined') {
        const path = window.location.pathname;
        const params = new URLSearchParams(window.location.search);
        const isLogin = path === '/login';
        setMode(isLogin ? 'login' : 'signup');

        const isSeller = params.get('role') === 'seller' || params.get('tab') === 'seller' || path === '/sell';
        setRole(isSeller ? 'seller' : 'user');

        const initialStore = params.get('store');
        if (initialStore) {
          setStoreName(initialStore);
        }

        const initialHandle = params.get('handle') || params.get('username');
        if (initialHandle) {
          setUsername(initialHandle.toLowerCase().replace(/[^a-z0-9_-]/g, ''));
        }
      } else {
        setMode(initialMode);
      }
    };

    syncState();
    window.addEventListener('popstate', syncState);
    return () => window.removeEventListener('popstate', syncState);
  }, [initialMode]);

  // Form Fields
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [storeName, setStoreName] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('store') || '';
    }
    return '';
  });
  const [username, setUsername] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const h = params.get('handle') || params.get('username');
      return h ? h.toLowerCase().replace(/[^a-z0-9_-]/g, '') : '';
    }
    return '';
  });
  const [email, setEmail] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('email') || '';
    }
    return '';
  });
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);

  // Status & Error
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [infoKey, setInfoKey] = useState(null);

  const searchParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams();
  const isSellerRole = role === 'seller' || searchParams.get('role') === 'seller' || searchParams.get('tab') === 'seller';

  const handleSwitchMode = (newMode) => {
    setError('');
    setMode(newMode);
    if (isSellerRole) {
      const handleQuery = username ? `&handle=${encodeURIComponent(username)}` : '';
      navigate(newMode === 'signup' ? `/signup?role=seller${handleQuery}` : '/login?role=seller');
    } else {
      navigate(newMode === 'signup' ? '/signup' : '/login');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (mode === 'signup') {
      if (!firstName.trim() || !lastName.trim()) {
        setError('Please enter your full first and last name.');
        return;
      }
      if (!username.trim()) {
        setError(isSellerRole ? 'Please choose a seller handle.' : 'Please choose a username.');
        return;
      }
      if (!email.trim() || !email.includes('@')) {
        setError('Please enter a valid email address.');
        return;
      }
      if (password.length < 8) {
        setError('Password must be at least 8 characters.');
        return;
      }
      if (!agreeTerms) {
        setError('Please agree to the Terms of Service and Privacy Policy.');
        return;
      }

      setLoading(true);
      try {
        await register({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          username: username.trim(),
          email: email.trim(),
          password,
          role: isSellerRole ? 'seller' : 'user',
        });
      } catch (err) {
        setError(err.message || 'Registration failed');
      } finally {
        setLoading(false);
      }
    } else {
      if (!identifier.trim()) {
        setError(isSellerRole ? 'Please enter your email or seller handle.' : 'Please enter your email or username.');
        return;
      }
      if (!password) {
        setError('Please enter your password.');
        return;
      }

      setLoading(true);
      try {
        await login({
          identifier: identifier.trim(),
          password,
        });
      } catch (err) {
        setError(err.message || 'Invalid credentials');
      } finally {
        setLoading(false);
      }
    }
  };

  // ─────────────────────────────────────────────────────────────────────────────
  // RENDER: SELLER PORTAL CENTERED STUDIO LAYOUT (when role === 'seller')
  // ─────────────────────────────────────────────────────────────────────────────
  if (isSellerRole) {
    return (
      <div className={styles.authLayout}>
        <header className={styles.topBar}>
          <div className={styles.brandWrap}>
            <BrandLogo href="/sell" />
            <span className={styles.sellerBadgePill}>SELLER</span>
          </div>

          <a
            href="/sell"
            className={styles.backLink}
            onClick={(e) => {
              e.preventDefault();
              navigate('/sell');
            }}
          >
            <ArrowLeft size={14} />
            <span>Back to Store</span>
          </a>
        </header>

        <main className={styles.mainCenter}>
          <div className={styles.formCard}>
            {/* Header */}
            <div className={styles.formHeader}>
              <div className={styles.eyebrowPill}>
                <span className={styles.eyebrowDot}>•</span>
                <span>SELLER PORTAL</span>
              </div>
              <h1 className={styles.heading}>
                {mode === 'signup' ? 'Create your seller account' : 'Seller Sign In'}
              </h1>
              <p className={styles.subtitle}>
                {mode === 'signup'
                  ? 'Enter your details to register as a Supernova merchant.'
                  : 'Enter your seller credentials to continue.'}
              </p>
            </div>

            {/* Toggle Pills: Create Seller Account | Seller Sign In (preserving ?role=seller) */}
            <div className={styles.modeToggleBar}>
              <button
                type="button"
                className={`${styles.modeToggleBtn} ${mode === 'signup' ? styles.modeActive : ''}`}
                onClick={() => handleSwitchMode('signup')}
              >
                Create Seller Account
              </button>
              <button
                type="button"
                className={`${styles.modeToggleBtn} ${mode === 'login' ? styles.modeActive : ''}`}
                onClick={() => handleSwitchMode('login')}
              >
                Seller Sign In
              </button>
            </div>

            {/* Form */}
            <form className={styles.authForm} onSubmit={handleSubmit} noValidate>
              {error && (
                <div className={styles.errorAlert} role="alert">
                  <AlertCircle size={15} />
                  <span>{error}</span>
                </div>
              )}

              {mode === 'signup' ? (
                <>
                  {/* First Name & Last Name */}
                  <div className={styles.twoColRow}>
                    <div className={styles.fieldGroup}>
                      <label className={styles.fieldLabel} htmlFor="sellerFirstName">
                        FIRST NAME
                      </label>
                      <input
                        id="sellerFirstName"
                        type="text"
                        className={styles.textInput}
                        placeholder="Elena"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        required
                      />
                    </div>
                    <div className={styles.fieldGroup}>
                      <label className={styles.fieldLabel} htmlFor="sellerLastName">
                        LAST NAME
                      </label>
                      <input
                        id="sellerLastName"
                        type="text"
                        className={styles.textInput}
                        placeholder="Rostova"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  {/* Store Name */}
                  <div className={styles.fieldGroup}>
                    <label className={styles.fieldLabel} htmlFor="sellerStoreName">
                      STORE NAME
                    </label>
                    <input
                      id="sellerStoreName"
                      type="text"
                      className={styles.textInput}
                      placeholder="Urban Craft Studio"
                      value={storeName}
                      onChange={(e) => setStoreName(e.target.value)}
                    />
                  </div>

                  {/* Username */}
                  <div className={styles.fieldGroup}>
                    <label className={styles.fieldLabel} htmlFor="sellerHandle">
                      USERNAME
                    </label>
                    <div className={styles.inputWrap}>
                      <span className={styles.inputPrefixIcon}>@</span>
                      <input
                        id="sellerHandle"
                        type="text"
                        className={`${styles.textInput} ${styles.withPrefix}`}
                        placeholder="seller_handle"
                        value={username}
                        onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''))}
                        required
                      />
                    </div>
                  </div>

                  {/* Email Address */}
                  <div className={styles.fieldGroup}>
                    <label className={styles.fieldLabel} htmlFor="sellerEmail">
                      EMAIL ADDRESS
                    </label>
                    <input
                      id="sellerEmail"
                      type="email"
                      className={styles.textInput}
                      placeholder="merchant@supernova.design"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>

                  {/* Password with Eye Toggle */}
                  <div className={styles.fieldGroup}>
                    <label className={styles.fieldLabel} htmlFor="sellerPassword">
                      PASSWORD
                    </label>
                    <div className={styles.inputWrap}>
                      <input
                        id="sellerPassword"
                        type={showPassword ? 'text' : 'password'}
                        className={`${styles.textInput} ${styles.withEye}`}
                        placeholder="••••••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                      />
                      <button
                        type="button"
                        className={styles.eyeBtn}
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  {/* Terms Checkbox */}
                  <label className={styles.termsLabel}>
                    <input
                      type="checkbox"
                      className={styles.checkbox}
                      checked={agreeTerms}
                      onChange={(e) => setAgreeTerms(e.target.checked)}
                    />
                    <span>
                      I accept the{' '}
                      <a
                        href="#terms"
                        className={styles.inlineLink}
                        onClick={(e) => {
                          e.preventDefault();
                          setInfoKey('terms');
                        }}
                      >
                        Terms of Service
                      </a>{' '}
                      and{' '}
                      <a
                        href="#privacy"
                        className={styles.inlineLink}
                        onClick={(e) => {
                          e.preventDefault();
                          setInfoKey('privacy');
                        }}
                      >
                        Privacy Policy
                      </a>
                      .
                    </span>
                  </label>

                  {/* "Create Seller Account →" Button */}
                  <button type="submit" className={styles.submitBtn} disabled={loading}>
                    {loading ? (
                      <>
                        <span className={styles.spinner} />
                        <span>Opening Store...</span>
                      </>
                    ) : (
                      <span>Create Seller Account &rarr;</span>
                    )}
                  </button>
                </>
              ) : (
                <>
                  {/* Email or Username */}
                  <div className={styles.fieldGroup}>
                    <label className={styles.fieldLabel} htmlFor="sellerLoginIdentifier">
                      EMAIL OR USERNAME
                    </label>
                    <input
                      id="sellerLoginIdentifier"
                      type="text"
                      className={styles.textInput}
                      placeholder="name@domain.com or username"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      required
                    />
                  </div>

                  {/* Password */}
                  <div className={styles.fieldGroup}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <label className={styles.fieldLabel} htmlFor="sellerLoginPassword">
                        PASSWORD
                      </label>
                      <a
                        href="#forgot-password"
                        className={styles.inlineLink}
                        style={{ fontSize: '11.5px' }}
                        onClick={(e) => {
                          e.preventDefault();
                          setInfoKey('forgot');
                        }}
                      >
                        Forgot password?
                      </a>
                    </div>
                    <div className={styles.inputWrap}>
                      <input
                        id="sellerLoginPassword"
                        type={showPassword ? 'text' : 'password'}
                        className={`${styles.textInput} ${styles.withEye}`}
                        placeholder="••••••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                      />
                      <button
                        type="button"
                        className={styles.eyeBtn}
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  <button type="submit" className={styles.submitBtn} disabled={loading}>
                    {loading ? (
                      <>
                        <span className={styles.spinner} />
                        <span>Signing In...</span>
                      </>
                    ) : (
                      <span>Seller Sign In &rarr;</span>
                    )}
                  </button>
                </>
              )}
            </form>

            {/* Quick-Access Demo Seller Pill */}
            <div className={styles.previewDivider}>
              <span className={styles.dividerText}>ONE-CLICK SELLER DEMO ACCESS</span>
            </div>

            <div className={styles.sellerDemoActionWrap}>
              <button
                type="button"
                className={styles.demoPillBtn}
                onClick={() => loginDemo('seller')}
                title="Instant login as Supernova Atelier (Seller)"
              >
                <span className={styles.demoDotSeller} />
                <span>Demo Seller</span>
              </button>
            </div>
          </div>

          <div className={styles.trustFooter}>
            <span className={styles.trustItem}>
              <Lock size={12} /> 256-bit SSL Secure
            </span>
            <span className={styles.trustDot}>•</span>
            <span className={styles.trustItem}>
              <ShieldCheck size={12} /> Verified Studios
            </span>
            <span className={styles.trustDot}>•</span>
            <span className={styles.trustItem}>
              <Zap size={12} /> Express Dispatch
            </span>
          </div>
        </main>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // RENDER: CUSTOMER CENTERED STUDIO AUTH LAYOUT (when role !== 'seller')
  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <div className={styles.authLayout}>
      <header className={styles.topBar}>
        <div className={styles.brandWrap}>
          <BrandLogo href="/" />
        </div>

        <a
          href="/"
          className={styles.backLink}
          onClick={(e) => {
            e.preventDefault();
            navigate('/');
          }}
        >
          <ArrowLeft size={14} />
          <span>Back to Store</span>
        </a>
      </header>

      <main className={styles.mainCenter}>
        <div className={styles.formCard}>
          {/* Heading & Subtitle */}
          <div className={styles.formHeader}>
            <div className={styles.eyebrowPill}>
              <span className={styles.eyebrowDot}>•</span>
              <span>MEMBER ACCESS</span>
            </div>
            <h1 className={styles.heading}>
              {mode === 'signup' ? 'Create your account' : 'Welcome back'}
            </h1>
            <p className={styles.subtitle}>
              {mode === 'signup'
                ? 'Enter your details to get started.'
                : 'Enter your details to continue.'}
            </p>
          </div>

          {/* Top Mode Toggle Pill */}
          <div className={styles.modeToggleBar}>
            <button
              type="button"
              className={`${styles.modeToggleBtn} ${mode === 'signup' ? styles.modeActive : ''}`}
              onClick={() => handleSwitchMode('signup')}
            >
              Create Account
            </button>
            <button
              type="button"
              className={`${styles.modeToggleBtn} ${mode === 'login' ? styles.modeActive : ''}`}
              onClick={() => handleSwitchMode('login')}
            >
              Sign In
            </button>
          </div>

          {/* Main Auth Form */}
          <form className={styles.authForm} onSubmit={handleSubmit} noValidate>
            {error && (
              <div className={styles.errorAlert} role="alert">
                <AlertCircle size={15} />
                <span>{error}</span>
              </div>
            )}

            {mode === 'signup' ? (
              <>
                {/* 2-column row: First Name and Last Name */}
                <div className={styles.twoColRow}>
                  <div className={styles.fieldGroup}>
                    <label className={styles.fieldLabel} htmlFor="firstName">
                      FIRST NAME
                    </label>
                    <input
                      id="firstName"
                      type="text"
                      className={styles.textInput}
                      placeholder="Elena"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      required
                    />
                  </div>
                  <div className={styles.fieldGroup}>
                    <label className={styles.fieldLabel} htmlFor="lastName">
                      LAST NAME
                    </label>
                    <input
                      id="lastName"
                      type="text"
                      className={styles.textInput}
                      placeholder="Rostova"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      required
                    />
                  </div>
                </div>

                {/* Username with @ prefix */}
                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel} htmlFor="signupUsername">
                    USERNAME
                  </label>
                  <div className={styles.inputWrap}>
                    <span className={styles.inputPrefixIcon}>@</span>
                    <input
                      id="signupUsername"
                      type="text"
                      className={`${styles.textInput} ${styles.withPrefix}`}
                      placeholder="elena_rostova"
                      value={username}
                      onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/\s+/g, '_'))}
                      required
                    />
                  </div>
                </div>

                {/* Email Address */}
                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel} htmlFor="signupEmail">
                    EMAIL ADDRESS
                  </label>
                  <input
                    id="signupEmail"
                    type="email"
                    className={styles.textInput}
                    placeholder="elena@supernova.design"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>

                {/* Password with Eye Toggle */}
                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel} htmlFor="signupPassword">
                    PASSWORD
                  </label>
                  <div className={styles.inputWrap}>
                    <input
                      id="signupPassword"
                      type={showPassword ? 'text' : 'password'}
                      className={`${styles.textInput} ${styles.withEye}`}
                      placeholder="••••••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      className={styles.eyeBtn}
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                {/* Terms checkbox */}
                <label className={styles.termsLabel}>
                  <input
                    type="checkbox"
                    className={styles.checkbox}
                    checked={agreeTerms}
                    onChange={(e) => setAgreeTerms(e.target.checked)}
                  />
                  <span>
                    I accept the{' '}
                    <a href="#" className={styles.inlineLink}>
                      Terms of Service
                    </a>{' '}
                    and{' '}
                    <a href="#" className={styles.inlineLink}>
                      Privacy Policy
                    </a>
                    .
                  </span>
                </label>

                <button type="submit" className={styles.submitBtn} disabled={loading}>
                  {loading ? (
                    <>
                      <span className={styles.spinner} />
                      <span>Creating Account...</span>
                    </>
                  ) : (
                    <span>Create Account &rarr;</span>
                  )}
                </button>
              </>
            ) : (
              <>
                {/* Email or Username */}
                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel} htmlFor="loginIdentifier">
                    EMAIL OR USERNAME
                  </label>
                  <input
                    id="loginIdentifier"
                    type="text"
                    className={styles.textInput}
                    placeholder="name@domain.com or username"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    required
                  />
                </div>

                {/* Password */}
                <div className={styles.fieldGroup}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <label className={styles.fieldLabel} htmlFor="loginPassword">
                      PASSWORD
                    </label>
                    <a href="#" className={styles.inlineLink} style={{ fontSize: '11.5px' }}>
                      Forgot password?
                    </a>
                  </div>
                  <div className={styles.inputWrap}>
                    <input
                      id="loginPassword"
                      type={showPassword ? 'text' : 'password'}
                      className={`${styles.textInput} ${styles.withEye}`}
                      placeholder="••••••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      className={styles.eyeBtn}
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <button type="submit" className={styles.submitBtn} disabled={loading}>
                  {loading ? (
                    <>
                      <span className={styles.spinner} />
                      <span>Signing In...</span>
                    </>
                  ) : (
                    <span>Sign In &rarr;</span>
                  )}
                </button>
              </>
            )}
          </form>

          {/* One-Click Preview Access */}
          <div className={styles.previewDivider}>
            <span className={styles.dividerText}>ONE-CLICK PREVIEW ACCESS</span>
          </div>

          <div className={styles.demoPillRow}>
            <button
              type="button"
              className={styles.demoPillBtn}
              onClick={() => loginDemo('user')}
              title="Instant login as Elena Rostova (Customer)"
            >
              <span className={styles.demoDotCustomer} />
              <span>Demo Customer</span>
            </button>
            <button
              type="button"
              className={styles.demoPillBtn}
              onClick={() => loginDemo('seller')}
              title="Instant login as Supernova Atelier (Seller)"
            >
              <span className={styles.demoDotSeller} />
              <span>Demo Seller</span>
            </button>
            <button
              type="button"
              className={styles.demoPillBtn}
              onClick={() => loginDemo('admin')}
              title="Instant login as Platform Admin (Admin)"
            >
              <span className={styles.demoDotAdmin} />
              <span>Demo Admin</span>
            </button>
          </div>
        </div>

        <div className={styles.trustFooter}>
          <span className={styles.trustItem}>
            <Lock size={12} /> 256-bit SSL Secure
          </span>
          <span className={styles.trustDot}>•</span>
          <span className={styles.trustItem}>
            <ShieldCheck size={12} /> Verified Studios
          </span>
          <span className={styles.trustDot}>•</span>
          <span className={styles.trustItem}>
            <Zap size={12} /> Express Dispatch
          </span>
        </div>
      </main>
      <InfoModal
        isOpen={Boolean(infoKey)}
        title={infoKey ? AUTH_INFO_CONTENT[infoKey]?.title : ''}
        subtitle={infoKey ? AUTH_INFO_CONTENT[infoKey]?.subtitle : ''}
        sections={infoKey ? AUTH_INFO_CONTENT[infoKey]?.sections : []}
        onClose={() => setInfoKey(null)}
      />
    </div>
  );
}
