export default function OrderProcessing() {
  return (
    <main className="pf-processing-page">
      <div className="pf-processing-container">
        {/* BRAND */}
        <header className="pf-processing-brand">
          <h1>
            Pickle Fusion<span>®</span>
          </h1>
          <div className="pf-processing-tagline">
            <span />
            TRADITIONAL <i>•</i> HOMEMADE <i>•</i> NATURAL
            <span />
          </div>
        </header>

        {/* PROCESSING CARD */}
        <section
          className="pf-processing-card"
          aria-live="polite"
          aria-busy="true"
        >
          {/* LOADER */}
          <div className="pf-processing-loader">
            <div className="pf-loader-ring" />
            <div className="pf-loader-center">
              <span />
            </div>
          </div>

          {/* HEADING */}
          <h2>Processing Your Order...</h2>

          <div className="pf-processing-heading-line" />

          <p className="pf-processing-description">
            Your payment was successful. We&apos;re securely verifying your
            payment and preparing your order.
          </p>

          {/* PROGRESS BAR */}
          <div
            className="pf-progress-track"
            role="progressbar"
            aria-label="Order processing"
          >
            <div className="pf-progress-fill" />
          </div>

          {/* ORDER STEPS */}
          <div className="pf-processing-steps">
            {/* STEP 1 */}
            <div className="pf-processing-step completed">
              <div className="pf-step-icon">
                <span>✓</span>
              </div>
              <strong>
                Payment
                <br />
                Received
              </strong>
            </div>

            <div className="pf-step-connector active" />

            {/* STEP 2 */}
            <div className="pf-processing-step current">
              <div className="pf-step-icon">
                <div className="pf-step-spinner" />
              </div>
              <strong>
                Verifying
                <br />
                Payment
              </strong>
            </div>

            <div className="pf-step-connector" />

            {/* STEP 3 */}
            <div className="pf-processing-step pending">
              <div className="pf-step-icon">
                <span />
              </div>
              <strong>
                Confirming
                <br />
                Order
              </strong>
            </div>
          </div>

          {/* SECURITY MESSAGE */}
          <div className="pf-processing-notice">
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="m9 12 2 2 4-4"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>

            <span>Please don&apos;t refresh or close this page.</span>
          </div>

          <p className="pf-processing-footer">
            Thank you for choosing Pickle Fusion!
          </p>
        </section>
      </div>
    </main>
  );
}
