/**
 * UniGuard - Universal Forgot Password Component with Email OTP Verification
 * Flow:
 *   Step 1: Verify Identity (NIC, Username, Email)
 *           - If mismatch -> Displays warning + direct link to Contact Support Agent.
 *           - If match -> Sends 6-digit OTP code + password updating criteria to registered email.
 *   Step 2: Enter & Verify 6-digit OTP code (with countdown timer & resend option).
 *   Step 3: Set New Password with live 5-criteria validation checklist.
 */

(function () {
  // Inject CSS styles for modal and multi-step wizard
  const style = document.createElement('style');
  style.id = 'ug-forgot-pwd-styles';
  style.textContent = `
    .ug-fp-link, a.ug-fp-link {
      color: #1976d2 !important;
      font-size: 13.5px !important;
      font-weight: 600 !important;
      text-decoration: none !important;
      cursor: pointer !important;
      display: inline-flex !important;
      align-items: center !important;
      gap: 6px !important;
      transition: all 0.2s ease !important;
    }
    .ug-fp-link:hover, a.ug-fp-link:hover {
      color: #0d47a1 !important;
      text-decoration: underline !important;
    }
    .ug-modal-overlay {
      position: fixed;
      top: 0;
      left: 0;
      width: 100vw;
      height: 100vh;
      background: rgba(16, 42, 67, 0.68);
      backdrop-filter: blur(4px);
      display: none;
      align-items: center;
      justify-content: center;
      z-index: 99999;
      padding: 16px;
      animation: ugFadeIn 0.2s ease;
    }
    .ug-modal-overlay.active {
      display: flex;
    }
    @keyframes ugFadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }
    .ug-modal-box {
      width: 100%;
      max-width: 520px;
      background: #ffffff;
      border-radius: 16px;
      box-shadow: 0 20px 45px rgba(0, 0, 0, 0.22);
      border: 1px solid #d7e1eb;
      overflow: hidden;
      animation: ugSlideUp 0.25s cubic-bezier(0.16, 1, 0.3, 1);
      display: flex;
      flex-direction: column;
    }
    @keyframes ugSlideUp {
      from { transform: translateY(18px) scale(0.97); opacity: 0; }
      to { transform: translateY(0) scale(1); opacity: 1; }
    }
    .ug-modal-header {
      background: linear-gradient(135deg, #102a43 0%, #163d63 100%);
      color: #ffffff;
      padding: 18px 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .ug-modal-header h3 {
      font-size: 1.05rem;
      font-weight: 700;
      margin: 0;
      display: flex;
      align-items: center;
      gap: 9px;
      letter-spacing: -0.2px;
    }
    .ug-modal-close {
      background: none;
      border: none;
      color: #cbd5e1;
      font-size: 1.5rem;
      cursor: pointer;
      line-height: 1;
      padding: 0 4px;
      transition: color 0.15s;
    }
    .ug-modal-close:hover {
      color: #ffffff;
    }
    /* STEPS BAR */
    .ug-steps-bar {
      display: flex;
      background: #f1f5f9;
      border-bottom: 1px solid #e2e8f0;
      padding: 10px 16px;
      gap: 6px;
    }
    .ug-step-item {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      font-size: 0.76rem;
      font-weight: 700;
      color: #94a3b8;
      padding: 6px 4px;
      border-radius: 6px;
      transition: all 0.2s ease;
    }
    .ug-step-item.active {
      color: #1976d2;
      background: #ffffff;
      box-shadow: 0 2px 4px rgba(0,0,0,0.05);
    }
    .ug-step-item.completed {
      color: #166534;
    }
    .ug-step-number {
      width: 18px;
      height: 18px;
      border-radius: 50%;
      background: #e2e8f0;
      color: #64748b;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.7rem;
    }
    .ug-step-item.active .ug-step-number {
      background: #1976d2;
      color: #ffffff;
    }
    .ug-step-item.completed .ug-step-number {
      background: #22c55e;
      color: #ffffff;
    }
    .ug-modal-body {
      padding: 22px 24px;
    }
    .ug-modal-desc {
      font-size: 0.85rem;
      color: #64748b;
      margin-bottom: 16px;
      line-height: 1.45;
    }
    .ug-form-group {
      margin-bottom: 14px;
      position: relative;
    }
    .ug-form-group label {
      display: block;
      font-size: 0.75rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: #334e68;
      margin-bottom: 5px;
    }
    .ug-form-group input {
      width: 100%;
      height: 42px;
      padding: 0 13px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      background: #f8fafc;
      font-size: 0.9rem;
      color: #0f172a;
      outline: none;
      transition: all 0.2s ease;
      box-sizing: border-box;
    }
    .ug-form-group input:focus {
      background: #ffffff;
      border-color: #1976d2;
      box-shadow: 0 0 0 3px rgba(25, 118, 210, 0.15);
    }
    .ug-pwd-toggle {
      position: absolute;
      right: 12px;
      top: 31px;
      background: none;
      border: none;
      color: #94a3b8;
      cursor: pointer;
      padding: 4px;
    }
    .ug-pwd-toggle:hover {
      color: #1976d2;
    }
    /* OTP INPUT BOXES */
    .ug-otp-inputs {
      display: flex;
      gap: 10px;
      justify-content: center;
      margin: 18px 0;
    }
    .ug-otp-digit {
      width: 48px;
      height: 52px;
      text-align: center;
      font-size: 1.4rem;
      font-weight: 800;
      border: 2px solid #cbd5e1;
      border-radius: 10px;
      background: #f8fafc;
      outline: none;
      transition: all 0.18s ease;
      color: #102a43;
    }
    .ug-otp-digit:focus {
      border-color: #1976d2;
      background: #ffffff;
      box-shadow: 0 0 0 3px rgba(25, 118, 210, 0.2);
    }
    .ug-otp-timer-box {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 0.8rem;
      color: #64748b;
      margin-top: 10px;
      margin-bottom: 14px;
    }
    .ug-otp-resend-link {
      color: #1976d2;
      font-weight: 600;
      text-decoration: none;
      cursor: pointer;
    }
    .ug-otp-resend-link:hover {
      text-decoration: underline;
    }
    .ug-otp-resend-link.disabled {
      color: #94a3b8;
      pointer-events: none;
      text-decoration: none;
    }
    .ug-modal-btn {
      width: 100%;
      height: 44px;
      background: linear-gradient(90deg, #1976d2 0%, #1e88e5 100%);
      color: #ffffff;
      border: none;
      border-radius: 9px;
      font-size: 0.92rem;
      font-weight: 700;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      box-shadow: 0 6px 14px rgba(25, 118, 210, 0.25);
      transition: all 0.2s ease;
      margin-top: 12px;
    }
    .ug-modal-btn:hover {
      background: linear-gradient(90deg, #1565c0 0%, #1976d2 100%);
      transform: translateY(-1px);
    }
    .ug-modal-btn:disabled {
      opacity: 0.65;
      cursor: not-allowed;
      transform: none;
    }
    .ug-alert {
      padding: 12px 14px;
      border-radius: 8px;
      font-size: 0.84rem;
      line-height: 1.45;
      margin-bottom: 16px;
      display: none;
    }
    .ug-alert.error {
      background: #fef2f2;
      color: #991b1b;
      border: 1px solid #fecaca;
    }
    .ug-alert.success {
      background: #f0fdf4;
      color: #166534;
      border: 1px solid #bbf7d0;
    }
    .ug-support-cta {
      margin-top: 10px;
      padding: 10px 12px;
      background: #ffffff;
      border: 1px dashed #f87171;
      border-radius: 6px;
      font-size: 0.82rem;
    }
    .ug-support-cta a {
      color: #dc2626;
      font-weight: 700;
      text-decoration: underline;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      margin-top: 4px;
    }
    .ug-criteria-box {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 10px 14px;
      margin: 12px 0 16px;
      font-size: 0.78rem;
    }
    .ug-criteria-box strong {
      display: block;
      color: #1e293b;
      margin-bottom: 6px;
    }
    .ug-criteria-box ul {
      margin: 0;
      padding-left: 0;
      list-style: none;
    }
    .ug-criteria-box li {
      margin-bottom: 3px;
      color: #64748b;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .ug-criteria-box li.valid {
      color: #166534;
      font-weight: 600;
    }
    .ug-criteria-box li i {
      font-size: 0.72rem;
    }
    .ug-dev-badge {
      background: #f0f9ff;
      border: 1px dashed #0284c7;
      color: #0369a1;
      padding: 8px 12px;
      border-radius: 6px;
      font-size: 0.78rem;
      margin: 10px 0;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .ug-dev-fill-btn {
      background: #0284c7;
      color: #fff;
      border: none;
      border-radius: 4px;
      padding: 3px 8px;
      font-size: 0.72rem;
      cursor: pointer;
      font-weight: 600;
    }
  `;
  document.head.appendChild(style);

  // Inject Modal HTML into DOM
  const modalHTML = `
    <div class="ug-modal-overlay" id="ugForgotPasswordModal" onclick="if(event.target===this) UgForgotPassword.close()">
      <div class="ug-modal-box">
        <div class="ug-modal-header">
          <h3><i class="fa-solid fa-shield-halved"></i> Password Recovery</h3>
          <button type="button" class="ug-modal-close" onclick="UgForgotPassword.close()">&times;</button>
        </div>

        <!-- STEP PROGRESS INDICATOR -->
        <div class="ug-steps-bar">
          <div class="ug-step-item active" id="ugStepItem1">
            <span class="ug-step-number">1</span> Verify Identity
          </div>
          <div class="ug-step-item" id="ugStepItem2">
            <span class="ug-step-number">2</span> Email OTP
          </div>
          <div class="ug-step-item" id="ugStepItem3">
            <span class="ug-step-number">3</span> New Password
          </div>
        </div>

        <div class="ug-modal-body">
          <div id="ugFpAlert" class="ug-alert"></div>

          <!-- STEP 1: IDENTITY FORM -->
          <div id="ugStep1Container">
            <div class="ug-modal-desc">
              Please enter your registered <strong>NIC</strong> and <strong>Email Address</strong> to receive a 6-digit verification code.
            </div>

            <form id="ugFpForm" onsubmit="UgForgotPassword.handleStep1Submit(event)">
              <div class="ug-form-group">
                <label for="ugFpNic">NIC *</label>
                <input type="text" id="ugFpNic" placeholder="e.g., 200012345678 or V-number" required>
              </div>

              <div class="ug-form-group">
                <label for="ugFpEmail">Registered Email Address *</label>
                <input type="email" id="ugFpEmail" placeholder="e.g., yourname@domain.com" required>
              </div>

              <button type="submit" id="ugFpBtn" class="ug-modal-btn">
                <i class="fa-solid fa-paper-plane"></i> Send 6-Digit OTP Code
              </button>
            </form>
          </div>

          <!-- STEP 2: OTP VERIFICATION -->
          <div id="ugStep2Container" style="display: none;">
            <div class="ug-modal-desc" id="ugOtpDesc">
              We have dispatched a 6-digit verification code to your email.
            </div>

            <div id="ugDevOtpContainer"></div>

            <form id="ugOtpForm" onsubmit="UgForgotPassword.handleStep2Submit(event)">
              <div class="ug-otp-inputs">
                <input type="text" class="ug-otp-digit" maxlength="1" data-idx="0" inputmode="numeric" autocomplete="one-time-code" required>
                <input type="text" class="ug-otp-digit" maxlength="1" data-idx="1" inputmode="numeric" required>
                <input type="text" class="ug-otp-digit" maxlength="1" data-idx="2" inputmode="numeric" required>
                <input type="text" class="ug-otp-digit" maxlength="1" data-idx="3" inputmode="numeric" required>
                <input type="text" class="ug-otp-digit" maxlength="1" data-idx="4" inputmode="numeric" required>
                <input type="text" class="ug-otp-digit" maxlength="1" data-idx="5" inputmode="numeric" required>
              </div>

              <div class="ug-otp-timer-box">
                <span id="ugOtpTimerText"><i class="fa-regular fa-clock"></i> Expires in: <strong id="ugCountdown">10:00</strong></span>
                <a href="javascript:void(0)" class="ug-otp-resend-link" id="ugResendBtn" onclick="UgForgotPassword.handleResendOtp()">
                  <i class="fa-solid fa-rotate-right"></i> Resend Code
                </a>
              </div>

              <div class="ug-criteria-box">
                <strong><i class="fa-solid fa-circle-info"></i> Password Criteria Sent to Your Email:</strong>
                <ul id="ugEmailCriteriaList">
                  <li><i class="fa-solid fa-check"></i> Minimum 8 characters in length</li>
                  <li><i class="fa-solid fa-check"></i> Contains uppercase & lowercase letters</li>
                  <li><i class="fa-solid fa-check"></i> Contains at least one number & special character</li>
                </ul>
              </div>

              <button type="submit" id="ugOtpVerifyBtn" class="ug-modal-btn">
                <i class="fa-solid fa-circle-check"></i> Verify OTP Code
              </button>

              <button type="button" class="ug-modal-btn" style="background:#64748b; margin-top:8px;" onclick="UgForgotPassword.goToStep(1)">
                <i class="fa-solid fa-arrow-left"></i> Change NIC / Email
              </button>
            </form>
          </div>

          <!-- STEP 3: RESET PASSWORD -->
          <div id="ugStep3Container" style="display: none;">
            <div class="ug-modal-desc">
              Your identity has been verified! Please set a new password meeting all criteria below.
            </div>

            <form id="ugResetForm" onsubmit="UgForgotPassword.handleStep3Submit(event)">
              <div class="ug-form-group">
                <label for="ugNewPassword">New Password *</label>
                <input type="password" id="ugNewPassword" placeholder="••••••••••••" oninput="UgForgotPassword.validatePasswordLive()" required>
                <button type="button" class="ug-pwd-toggle" onclick="UgForgotPassword.togglePassword('ugNewPassword', this)">
                  <i class="fa-solid fa-eye"></i>
                </button>
              </div>

              <div class="ug-form-group">
                <label for="ugConfirmPassword">Confirm New Password *</label>
                <input type="password" id="ugConfirmPassword" placeholder="••••••••••••" oninput="UgForgotPassword.validatePasswordLive()" required>
                <button type="button" class="ug-pwd-toggle" onclick="UgForgotPassword.togglePassword('ugConfirmPassword', this)">
                  <i class="fa-solid fa-eye"></i>
                </button>
              </div>

              <div class="ug-criteria-box">
                <strong><i class="fa-solid fa-clipboard-check"></i> Security Requirements:</strong>
                <ul>
                  <li id="ugRuleLength"><i class="fa-solid fa-circle"></i> Minimum 8 characters</li>
                  <li id="ugRuleUpper"><i class="fa-solid fa-circle"></i> At least one uppercase letter (A-Z)</li>
                  <li id="ugRuleLower"><i class="fa-solid fa-circle"></i> At least one lowercase letter (a-z)</li>
                  <li id="ugRuleNum"><i class="fa-solid fa-circle"></i> At least one number (0-9)</li>
                  <li id="ugRuleSpecial"><i class="fa-solid fa-circle"></i> At least one special symbol (!@#$%^&*)</li>
                  <li id="ugRuleMatch"><i class="fa-solid fa-circle"></i> Passwords must match</li>
                </ul>
              </div>

              <button type="submit" id="ugResetSubmitBtn" class="ug-modal-btn">
                <i class="fa-solid fa-lock"></i> Update Password & Proceed
              </button>
            </form>
          </div>

        </div>
      </div>
    </div>
  `;

  document.addEventListener('DOMContentLoaded', () => {
    document.body.insertAdjacentHTML('beforeend', modalHTML);
    UgForgotPassword.initOtpInputs();
  });

  // Global Controller Object
  window.UgForgotPassword = {
    currentEmail: '',
    currentRole: '',
    resetToken: '',
    timerInterval: null,
    secondsLeft: 600,

    initOtpInputs() {
      const inputs = document.querySelectorAll('.ug-otp-digit');
      inputs.forEach((input, index) => {
        input.addEventListener('input', (e) => {
          const val = e.target.value.replace(/[^0-9]/g, '');
          e.target.value = val ? val[0] : '';
          if (val && index < inputs.length - 1) {
            inputs[index + 1].focus();
          }
        });

        input.addEventListener('keydown', (e) => {
          if (e.key === 'Backspace' && !input.value && index > 0) {
            inputs[index - 1].focus();
          }
        });

        input.addEventListener('paste', (e) => {
          e.preventDefault();
          const pasteData = (e.clipboardData || window.clipboardData).getData('text').replace(/[^0-9]/g, '');
          if (pasteData) {
            inputs.forEach((inp, i) => {
              inp.value = pasteData[i] || '';
            });
            const lastIndex = Math.min(pasteData.length, inputs.length) - 1;
            if (lastIndex >= 0) inputs[lastIndex].focus();
          }
        });
      });
    },

    open(initialEmail = '') {
      const modal = document.getElementById('ugForgotPasswordModal');
      this.goToStep(1);

      if (initialEmail) {
        const eInput = document.getElementById('ugFpEmail');
        if (eInput) eInput.value = initialEmail;
      }

      if (modal) {
        modal.classList.add('active');
        const firstInput = document.getElementById('ugFpNic');
        if (firstInput) setTimeout(() => firstInput.focus(), 120);
      }
    },

    close() {
      const modal = document.getElementById('ugForgotPasswordModal');
      if (modal) modal.classList.remove('active');
      if (this.timerInterval) clearInterval(this.timerInterval);
    },

    goToStep(step) {
      const alertBox = document.getElementById('ugFpAlert');
      if (alertBox) {
        alertBox.style.display = 'none';
        alertBox.innerHTML = '';
      }

      const s1 = document.getElementById('ugStep1Container');
      const s2 = document.getElementById('ugStep2Container');
      const s3 = document.getElementById('ugStep3Container');

      const i1 = document.getElementById('ugStepItem1');
      const i2 = document.getElementById('ugStepItem2');
      const i3 = document.getElementById('ugStepItem3');

      [i1, i2, i3].forEach(item => { if (item) item.className = 'ug-step-item'; });

      if (step === 1) {
        if (s1) s1.style.display = 'block';
        if (s2) s2.style.display = 'none';
        if (s3) s3.style.display = 'none';
        if (i1) i1.className = 'ug-step-item active';
      } else if (step === 2) {
        if (s1) s1.style.display = 'none';
        if (s2) s2.style.display = 'block';
        if (s3) s3.style.display = 'none';
        if (i1) i1.className = 'ug-step-item completed';
        if (i2) i2.className = 'ug-step-item active';
        this.startOtpTimer();
        const firstOtp = document.querySelector('.ug-otp-digit');
        if (firstOtp) setTimeout(() => firstOtp.focus(), 100);
      } else if (step === 3) {
        if (s1) s1.style.display = 'none';
        if (s2) s2.style.display = 'none';
        if (s3) s3.style.display = 'block';
        if (i1) i1.className = 'ug-step-item completed';
        if (i2) i2.className = 'ug-step-item completed';
        if (i3) i3.className = 'ug-step-item active';
        const newPwd = document.getElementById('ugNewPassword');
        if (newPwd) setTimeout(() => newPwd.focus(), 100);
      }
    },

    startOtpTimer() {
      if (this.timerInterval) clearInterval(this.timerInterval);
      this.secondsLeft = 600;
      const countEl = document.getElementById('ugCountdown');
      const resendBtn = document.getElementById('ugResendBtn');
      if (resendBtn) resendBtn.classList.add('disabled');

      const updateTimer = () => {
        const mins = Math.floor(this.secondsLeft / 60);
        const secs = this.secondsLeft % 60;
        if (countEl) countEl.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

        if (this.secondsLeft <= 540 && resendBtn) {
          resendBtn.classList.remove('disabled');
        }

        if (this.secondsLeft <= 0) {
          clearInterval(this.timerInterval);
          if (countEl) countEl.textContent = 'Expired';
          if (resendBtn) resendBtn.classList.remove('disabled');
        }
        this.secondsLeft--;
      };

      updateTimer();
      this.timerInterval = setInterval(updateTimer, 1000);
    },

    async handleStep1Submit(e) {
      e.preventDefault();
      const alertBox = document.getElementById('ugFpAlert');
      const submitBtn = document.getElementById('ugFpBtn');

      const nic = document.getElementById('ugFpNic').value.trim();
      const email = document.getElementById('ugFpEmail').value.trim();

      alertBox.style.display = 'none';
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Verifying Credentials...';

      try {
        const response = await fetch('/Uniguard/BackEnd/index.php?action=forgot_password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ nic, email })
        });

        const data = await response.json();

        if (response.ok && data.status === 'success' && data.matched) {
          this.currentEmail = data.email || email;
          this.currentRole = (data.user && data.user.role) ? data.user.role : '';

          const otpDesc = document.getElementById('ugOtpDesc');
          if (otpDesc) {
            otpDesc.innerHTML = `A 6-digit verification code has been dispatched to <strong>${data.email_masked || email}</strong>.`;
          }

          // Populate criteria list in Step 2
          if (Array.isArray(data.criteria)) {
            const listEl = document.getElementById('ugEmailCriteriaList');
            if (listEl) {
              listEl.innerHTML = data.criteria.map(c => `<li><i class="fa-solid fa-check"></i> ${c}</li>`).join('');
            }
          }

          // Developer helper badge for testing in localhost environments without SMTP
          const devContainer = document.getElementById('ugDevOtpContainer');
          if (devContainer && data.dev_otp) {
            devContainer.innerHTML = `
              <div class="ug-dev-badge">
                <span><i class="fa-solid fa-code"></i> Local Dev OTP: <strong>${data.dev_otp}</strong></span>
                <button type="button" class="ug-dev-fill-btn" onclick="UgForgotPassword.autoFillOtp('${data.dev_otp}')">Auto-fill</button>
              </div>
            `;
          }

          this.goToStep(2);
        } else {
          // MISMATCH: Prompt to contact support account via email directly
          alertBox.className = 'ug-alert error';
          const supportEmail = data.support_email || 'support@uniguard.lk';
          const mailSubject = encodeURIComponent("Account Verification Assistance: " + email);
          const mailBody = encodeURIComponent(
            `Hello UniGuard Support Team,\n\nI am unable to reset my account password as my credentials did not match system records.\n\nMy Details:\n- NIC: ${nic}\n- Email: ${email}\n\nPlease assist me with verifying and recovering my account.\n\nThank you.`
          );
          const mailtoLink = `mailto:${supportEmail}?subject=${mailSubject}&body=${mailBody}`;

          alertBox.innerHTML = `
            <strong><i class="fa-solid fa-circle-xmark"></i> Verification Failed:</strong><br>
            The provided NIC and Email Address do not match our system records.
            <div class="ug-support-cta">
              <i class="fa-solid fa-envelope" style="color:#dc2626; margin-right:5px;"></i>
              <strong>Please contact our Support Account via email:</strong><br>
              <a href="${mailtoLink}">
                <i class="fa-solid fa-paper-plane"></i> ${supportEmail}
              </a>
            </div>
          `;
          alertBox.style.display = 'block';
        }
      } catch (err) {
        console.error('Identity verification error:', err);
        alertBox.className = 'ug-alert error';
        alertBox.innerHTML = `
          <strong><i class="fa-solid fa-triangle-exclamation"></i> Error:</strong> Could not connect to verification server.
          <div class="ug-support-cta">
            <i class="fa-solid fa-envelope" style="color:#dc2626; margin-right:5px;"></i>
            <strong>Contact Support:</strong>
            <a href="mailto:support@uniguard.lk?subject=UniGuard%20Support%20Inquiry">support@uniguard.lk &rarr;</a>
          </div>
        `;
        alertBox.style.display = 'block';
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i class="fa-solid fa-paper-plane"></i> Send 6-Digit OTP Code';
      }
    },

    autoFillOtp(code) {
      const inputs = document.querySelectorAll('.ug-otp-digit');
      inputs.forEach((inp, idx) => {
        inp.value = code[idx] || '';
      });
      if (inputs.length) inputs[inputs.length - 1].focus();
    },

    async handleResendOtp() {
      const alertBox = document.getElementById('ugFpAlert');
      const resendBtn = document.getElementById('ugResendBtn');
      if (resendBtn.classList.contains('disabled')) return;

      resendBtn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Resending...';
      resendBtn.classList.add('disabled');

      try {
        const response = await fetch('/Uniguard/BackEnd/index.php?action=resend_otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: this.currentEmail })
        });

        const data = await response.json();

        if (response.ok && data.status === 'success') {
          alertBox.className = 'ug-alert success';
          alertBox.innerHTML = `<strong><i class="fa-solid fa-circle-check"></i> Sent!</strong> ${data.message}`;
          alertBox.style.display = 'block';

          if (data.dev_otp) {
            const devContainer = document.getElementById('ugDevOtpContainer');
            if (devContainer) {
              devContainer.innerHTML = `
                <div class="ug-dev-badge">
                  <span><i class="fa-solid fa-code"></i> Local Dev OTP: <strong>${data.dev_otp}</strong></span>
                  <button type="button" class="ug-dev-fill-btn" onclick="UgForgotPassword.autoFillOtp('${data.dev_otp}')">Auto-fill</button>
                </div>
              `;
            }
          }

          this.startOtpTimer();
        } else {
          alertBox.className = 'ug-alert error';
          alertBox.textContent = data.message || 'Could not resend OTP code.';
          alertBox.style.display = 'block';
        }
      } catch (err) {
        console.error('Resend error:', err);
      } finally {
        resendBtn.innerHTML = '<i class="fa-solid fa-rotate-right"></i> Resend Code';
      }
    },

    async handleStep2Submit(e) {
      e.preventDefault();
      const alertBox = document.getElementById('ugFpAlert');
      const verifyBtn = document.getElementById('ugOtpVerifyBtn');

      const digits = Array.from(document.querySelectorAll('.ug-otp-digit')).map(i => i.value).join('');

      if (digits.length !== 6) {
        alertBox.className = 'ug-alert error';
        alertBox.innerHTML = '<strong><i class="fa-solid fa-circle-exclamation"></i> Incomplete Code:</strong> Please enter the full 6-digit verification code.';
        alertBox.style.display = 'block';
        return;
      }

      alertBox.style.display = 'none';
      verifyBtn.disabled = true;
      verifyBtn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Verifying Code...';

      try {
        const response = await fetch('/Uniguard/BackEnd/index.php?action=verify_otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: this.currentEmail,
            otp: digits
          })
        });

        const data = await response.json();

        if (response.ok && data.status === 'success') {
          this.resetToken = data.token;
          if (data.role) this.currentRole = data.role;
          this.goToStep(3);
        } else {
          alertBox.className = 'ug-alert error';
          alertBox.innerHTML = `<strong><i class="fa-solid fa-circle-xmark"></i> Verification Failed:</strong> ${data.message || 'Invalid code.'}`;
          alertBox.style.display = 'block';
        }
      } catch (err) {
        console.error('OTP verify error:', err);
        alertBox.className = 'ug-alert error';
        alertBox.textContent = 'Server connection error. Please try again.';
        alertBox.style.display = 'block';
      } finally {
        verifyBtn.disabled = false;
        verifyBtn.innerHTML = '<i class="fa-solid fa-circle-check"></i> Verify OTP Code';
      }
    },

    validatePasswordLive() {
      const p = document.getElementById('ugNewPassword').value;
      const c = document.getElementById('ugConfirmPassword').value;

      const isLength = p.length >= 8;
      const isUpper = /[A-Z]/.test(p);
      const isLower = /[a-z]/.test(p);
      const isNum = /[0-9]/.test(p);
      const isSpecial = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(p);
      const isMatch = p && c && (p === c);

      this.updateRuleUi('ugRuleLength', isLength);
      this.updateRuleUi('ugRuleUpper', isUpper);
      this.updateRuleUi('ugRuleLower', isLower);
      this.updateRuleUi('ugRuleNum', isNum);
      this.updateRuleUi('ugRuleSpecial', isSpecial);
      this.updateRuleUi('ugRuleMatch', isMatch);

      return isLength && isUpper && isLower && isNum && isSpecial && isMatch;
    },

    updateRuleUi(elementId, isValid) {
      const el = document.getElementById(elementId);
      if (!el) return;
      const icon = el.querySelector('i');
      if (isValid) {
        el.className = 'valid';
        if (icon) icon.className = 'fa-solid fa-circle-check';
      } else {
        el.className = '';
        if (icon) icon.className = 'fa-solid fa-circle';
      }
    },

    togglePassword(inputId, btn) {
      const input = document.getElementById(inputId);
      if (!input) return;
      const icon = btn.querySelector('i');
      if (input.type === 'password') {
        input.type = 'text';
        if (icon) icon.className = 'fa-solid fa-eye-slash';
      } else {
        input.type = 'password';
        if (icon) icon.className = 'fa-solid fa-eye';
      }
    },

    async handleStep3Submit(e) {
      e.preventDefault();
      const alertBox = document.getElementById('ugFpAlert');
      const submitBtn = document.getElementById('ugResetSubmitBtn');

      if (!this.validatePasswordLive()) {
        alertBox.className = 'ug-alert error';
        alertBox.innerHTML = '<strong><i class="fa-solid fa-triangle-exclamation"></i> Password Requirements Unmet:</strong> Please ensure your password meets all criteria and the two entries match.';
        alertBox.style.display = 'block';
        return;
      }

      const newPassword = document.getElementById('ugNewPassword').value;
      const confirmPassword = document.getElementById('ugConfirmPassword').value;

      alertBox.style.display = 'none';
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Updating Password...';

      try {
        const response = await fetch('/Uniguard/BackEnd/index.php?action=reset_password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            token: this.resetToken,
            new_password: newPassword,
            confirm_password: confirmPassword
          })
        });

        const data = await response.json();

        if (response.ok && data.status === 'success') {
          alertBox.className = 'ug-alert success';
          alertBox.innerHTML = `<strong><i class="fa-solid fa-circle-check"></i> Password Updated!</strong><br>${data.message}<br><br><span style="font-size:0.8rem; color:#166534;"><i class="fa-solid fa-spinner fa-spin"></i> Redirecting to your dashboard...</span>`;
          alertBox.style.display = 'block';
          document.getElementById('ugResetForm').style.display = 'none';

          setTimeout(() => {
            if (data.redirect) {
              window.location.href = data.redirect;
            } else {
              window.location.reload();
            }
          }, 2000);
        } else {
          alertBox.className = 'ug-alert error';
          alertBox.innerHTML = `<strong><i class="fa-solid fa-circle-xmark"></i> Update Failed:</strong> ${data.message || 'Could not update password.'}`;
          alertBox.style.display = 'block';
        }
      } catch (err) {
        console.error('Password reset submit error:', err);
        alertBox.className = 'ug-alert error';
        alertBox.textContent = 'Server connection error. Please try again.';
        alertBox.style.display = 'block';
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i class="fa-solid fa-lock"></i> Update Password & Proceed';
      }
    }
  };
})();
