import { useState } from 'react';
import { useDispatch } from 'react-redux';
import {
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import api from '../api/axios';
import { showToast } from '../store/slices/uiSlice';
import { navigate } from '../utils/navigation';
import authStyles from './AuthPage.module.scss';
import styles from './ForgotPassword.module.scss';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ForgotPassword() {
  const dispatch = useDispatch();

  const searchParams =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams();
  const isSellerRole = searchParams.get('role') === 'seller';
  const backToSignInPath = isSellerRole ? '/login?role=seller' : '/login';

  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRequestReset = async (e) => {
    e.preventDefault();
    if (loading) return;
    setError('');
    const trimmedEmail = email.trim();
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.post('/forgot-password', { email: trimmedEmail });
      setEmail(trimmedEmail);
      setStep(2);
      dispatch(
        showToast({
          title: res.data?.message || `Reset code sent to ${trimmedEmail}`,
        })
      );
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.errors?.[0]?.msg ||
        'Could not send reset code. Please try again.';
      setError(msg);
      dispatch(showToast({ title: msg }));
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (loading) return;
    setError('');

    if (otpCode.trim().length !== 6) {
      setError('Please enter the 6-digit verification code.');
      return;
    }
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.post('/reset-password', {
        email,
        otp: otpCode.trim(),
        newPassword,
      });
      setStep(3);
      dispatch(
        showToast({
          title: res.data?.message || 'Password updated successfully',
        })
      );
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.errors?.[0]?.msg ||
        'Invalid or expired OTP. Please try again.';
      setError(msg);
      dispatch(showToast({ title: msg }));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={authStyles.authLayout}>
      <header className={authStyles.topBar}>
        <div className={authStyles.brandWrap}>
          <BrandLogo href={isSellerRole ? '/sell' : '/'} />
          {isSellerRole && <span className={authStyles.sellerBadgePill}>SELLER</span>}
        </div>
      </header>

      <main className={authStyles.mainCenter}>
        <div className={styles.forgotCard}>
          <div className={authStyles.formHeader}>
            <div className={authStyles.cardTopRow}>
              <a
                href={backToSignInPath}
                className={authStyles.cardBackPill}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(backToSignInPath);
                }}
              >
                <ArrowLeft size={12} />
                <span>Back</span>
              </a>
              <div className={authStyles.eyebrowPill}>
                <span className={authStyles.eyebrowDot}>•</span>
                <span>{isSellerRole ? 'SELLER RECOVERY' : 'ACCOUNT RECOVERY'}</span>
              </div>
              <span />
            </div>
            <h1 className={authStyles.heading}>
              {step === 1 && 'Reset your password'}
              {step === 2 && 'Verify & set password'}
              {step === 3 && 'All set'}
            </h1>
            <p className={authStyles.subtitle}>
              {step === 1 && 'Enter your account email and we will send a 6-digit reset code.'}
              {step === 2 && 'Enter the 6-digit code and choose a new password.'}
              {step === 3 && 'Your account credentials have been updated.'}
            </p>
          </div>

          <div className={styles.stepBar} aria-label={`Step ${step} of 3`}>
            <div
              className={`${styles.stepSegment} ${
                step === 1 ? styles.stepActive : styles.stepDone
              }`}
            />
            <div
              className={`${styles.stepSegment} ${
                step === 2 ? styles.stepActive : step > 2 ? styles.stepDone : ''
              }`}
            />
            <div className={`${styles.stepSegment} ${step === 3 ? styles.stepDone : ''}`} />
          </div>

          {step === 1 && (
            <form className={authStyles.authForm} onSubmit={handleRequestReset} noValidate>
              {error && (
                <div className={authStyles.errorAlert} role="alert">
                  <AlertCircle size={15} />
                  <span>{error}</span>
                </div>
              )}

              <div className={authStyles.fieldGroup}>
                <label className={authStyles.fieldLabel} htmlFor="resetEmail">
                  EMAIL ADDRESS
                </label>
                <input
                  id="resetEmail"
                  type="email"
                  className={authStyles.textInput}
                  placeholder="name@domain.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <button type="submit" className={authStyles.submitBtn} disabled={loading}>
                <span>{loading ? 'Sending...' : 'Send Reset Code \u2192'}</span>
              </button>
            </form>
          )}

          {step === 2 && (
            <form className={authStyles.authForm} onSubmit={handleResetPassword} noValidate>
              {error && (
                <div className={authStyles.errorAlert} role="alert">
                  <AlertCircle size={15} />
                  <span>{error}</span>
                </div>
              )}

              <div className={styles.targetEmailRow}>
                <span className={styles.targetEmailText}>{email}</span>
                <button
                  type="button"
                  className={styles.changeEmailBtn}
                  onClick={() => {
                    setError('');
                    setStep(1);
                  }}
                >
                  Change email
                </button>
              </div>

              <div className={authStyles.fieldGroup}>
                <label className={authStyles.fieldLabel} htmlFor="resetOtp">
                  6-DIGIT VERIFICATION CODE
                </label>
                <input
                  id="resetOtp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  className={`${authStyles.textInput} ${styles.otpInput}`}
                  placeholder="000000"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  required
                />
              </div>

              <div className={authStyles.fieldGroup}>
                <label className={authStyles.fieldLabel} htmlFor="newPassword">
                  NEW PASSWORD
                </label>
                <div className={authStyles.inputWrap}>
                  <input
                    id="newPassword"
                    type={showNewPassword ? 'text' : 'password'}
                    className={`${authStyles.textInput} ${authStyles.withEye}`}
                    placeholder="At least 6 characters"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className={authStyles.eyeBtn}
                    onClick={() => setShowNewPassword((prev) => !prev)}
                    aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                  >
                    {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div className={authStyles.fieldGroup}>
                <label className={authStyles.fieldLabel} htmlFor="confirmNewPassword">
                  CONFIRM PASSWORD
                </label>
                <div className={authStyles.inputWrap}>
                  <input
                    id="confirmNewPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    className={`${authStyles.textInput} ${authStyles.withEye}`}
                    placeholder="Repeat new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className={authStyles.eyeBtn}
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                  >
                    {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button type="submit" className={authStyles.submitBtn} disabled={loading}>
                <span>{loading ? 'Updating...' : 'Reset Password \u2192'}</span>
              </button>
            </form>
          )}

          {step === 3 && (
            <div className={styles.successBox}>
              <div className={styles.successIconWrap}>
                <CheckCircle2 size={24} />
              </div>
              <h2 className={styles.successTitle}>Password Reset Complete</h2>
              <p className={styles.successText}>
                Your password for <strong>{email}</strong> has been updated. You can now sign in with your new password.
              </p>
              <button
                type="button"
                className={authStyles.submitBtn}
                onClick={() => navigate(backToSignInPath)}
              >
                <span>Back to Sign In &rarr;</span>
              </button>
            </div>
          )}
        </div>

        <div className={authStyles.trustFooter}>
          <span className={authStyles.trustItem}>
            <Lock size={12} /> 256-bit SSL Secure
          </span>
          <span className={authStyles.trustDot}>•</span>
          <span className={authStyles.trustItem}>
            <ShieldCheck size={12} /> Verified Studios
          </span>
          <span className={authStyles.trustDot}>•</span>
          <span className={authStyles.trustItem}>
            <Zap size={12} /> Express Dispatch
          </span>
        </div>
      </main>
    </div>
  );
}
