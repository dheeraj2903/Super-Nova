import styles from '../../pages/SellerDashboard.module.scss';

export default function SellerSettingsTab({ draftSettings, setDraftSettings, onSaveSettings }) {
  return (
    <div className={styles.settingsContainer}>
      {/* Clean & Airy Settings Form Card */}
      <form className={styles.profileCardLarge} onSubmit={onSaveSettings}>
        <h3 className={styles.settingsSectionTitle}>Store Profile &amp; Payout Settings</h3>
        <p className={styles.settingsSectionDesc}>
          Update your merchant identity, GST / Tax ID, payout alerts, and storefront availability.
        </p>

        <div className={styles.settingsFormGrid}>
          <div className={styles.formGroup}>
            <label className={styles.formLabel} htmlFor="sellerStoreName">
              Store Name
            </label>
            <input
              id="sellerStoreName"
              type="text"
              className={styles.formInput}
              value={draftSettings.storeName}
              onChange={(e) => setDraftSettings((prev) => ({ ...prev, storeName: e.target.value }))}
              required
            />
          </div>

          <div className={styles.formGroup}>
            <label className={styles.formLabel} htmlFor="sellerContactEmail">
              Contact Email
            </label>
            <input
              id="sellerContactEmail"
              type="email"
              className={styles.formInput}
              value={draftSettings.contactEmail}
              onChange={(e) => setDraftSettings((prev) => ({ ...prev, contactEmail: e.target.value }))}
              required
            />
          </div>

          <div className={styles.formGroup}>
            <label className={styles.formLabel} htmlFor="sellerGstNumber">
              GST / Tax ID
            </label>
            <input
              id="sellerGstNumber"
              type="text"
              className={styles.formInput}
              placeholder="e.g. 27AABCS1429B1Z5"
              value={draftSettings.gstNumber}
              onChange={(e) => setDraftSettings((prev) => ({ ...prev, gstNumber: e.target.value }))}
            />
          </div>

          <div className={styles.formGroup}>
            <label className={styles.formLabel} htmlFor="sellerDispatchHub">
              Dispatch Hub
            </label>
            <input
              id="sellerDispatchHub"
              type="text"
              className={styles.formInput}
              value={draftSettings.dispatchHub}
              onChange={(e) => setDraftSettings((prev) => ({ ...prev, dispatchHub: e.target.value }))}
              required
            />
          </div>

          <div className={styles.toggleRow}>
            <div>
              <div className={styles.toggleTitle}>Order &amp; Payout Alerts</div>
              <div className={styles.toggleSub}>
                {draftSettings.payoutAlerts
                  ? 'Instant email & dashboard alerts enabled for orders and settlements'
                  : 'Order and payout alert notifications paused'}
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={draftSettings.payoutAlerts}
              className={`${styles.toggleSwitch} ${draftSettings.payoutAlerts ? styles.toggleOn : ''}`}
              onClick={() =>
                setDraftSettings((prev) => ({ ...prev, payoutAlerts: !prev.payoutAlerts }))
              }
            >
              <span className={styles.toggleKnob} />
            </button>
          </div>

          <div className={styles.toggleRow}>
            <div>
              <div className={styles.toggleTitle}>Storefront Availability</div>
              <div className={styles.toggleSub}>
                {draftSettings.isStoreOpen
                  ? 'Store is open and accepting orders'
                  : 'Vacation mode: new orders paused'}
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={draftSettings.isStoreOpen}
              className={`${styles.toggleSwitch} ${draftSettings.isStoreOpen ? styles.toggleOn : ''}`}
              onClick={() =>
                setDraftSettings((prev) => ({ ...prev, isStoreOpen: !prev.isStoreOpen }))
              }
            >
              <span className={styles.toggleKnob} />
            </button>
          </div>
        </div>

        <div className={styles.settingsSaveRow}>
          <button type="submit" className={styles.primaryAddBtn}>
            Save Store Settings
          </button>
        </div>
      </form>
    </div>
  );
}
