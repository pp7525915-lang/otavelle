(() => {
  "use strict";
  const url = String(window.OTAVELLE_SUPABASE_URL || "").trim();
  const anonKey = String(window.OTAVELLE_SUPABASE_ANON_KEY || "").trim();
  const byId = (id) => document.getElementById(id);
  const signInForm = byId("auth-signin-form");
  const signUpForm = byId("auth-signup-form");
  const signedInPanel = byId("auth-signed-in");
  const message = byId("auth-message");
  if (!signInForm || !signUpForm || !signedInPanel) return;

  let client = null;
  let mode = "signin";
  const setMessage = (text, isError = false) => {
    message.textContent = text;
    message.classList.toggle("is-visible", Boolean(text));
    message.classList.toggle("is-error", Boolean(isError));
  };
  const setBusy = (form, busy) => {
    form.querySelectorAll("button").forEach(button => { button.disabled = busy; });
  };
  const showMode = (next) => {
    mode = next;
    signInForm.hidden = next !== "signin";
    signUpForm.hidden = next !== "signup";
    byId("auth-description").textContent = next === "signup"
      ? "Choose a unique username and verify your email to create your Otavelle account."
      : "Sign in with your email address or username and password.";
    setMessage("");
  };
  document.querySelectorAll("[data-auth-mode]").forEach(button => {
    button.addEventListener("click", () => showMode(button.dataset.authMode));
  });

  const renderSession = (session) => {
    const user = session?.user;
    byId("auth-state-badge").textContent = user ? "Signed in" : "Guest";
    byId("account-auth-title").textContent = user ? "Your Otavelle account" : "Sign in or create an account";
    byId("auth-description").textContent = user ? "Your account is connected. Your watch collection remains safely on this device until cloud sync is added." : "Create an account to prepare for secure cloud backup. Your existing local collection will not be changed by signing in.";
    signedInPanel.hidden = !user;
    signInForm.hidden = Boolean(user) || mode !== "signin";
    signUpForm.hidden = Boolean(user) || mode !== "signup";
    const username = user?.user_metadata?.username || "";
    const profileName = byId("account-display-name");
    const profileBio = byId("account-bio");
    const profileAvatar = byId("account-avatar");
    const profileMode = document.querySelector("#account-view .account-mode");
    let localProfile = {};
    try { localProfile = JSON.parse(localStorage.getItem("otavelle-v2-profile") || "{}") || {}; } catch {}
    const hasCustomName = Boolean(localProfile.displayName && localProfile.displayName !== "Guest profile");
    if (profileName && !hasCustomName) profileName.textContent = user ? (username ? "@" + username : "Otavelle member") : "Guest profile";
    if (profileBio && !localProfile.bio) profileBio.textContent = "Your personal space in the Otavelle universe.";
    if (profileAvatar && !localProfile.avatar) profileAvatar.textContent = "✦";
    if (profileMode) profileMode.innerHTML = user ? "<i></i> OTAVELLE ACCOUNT · SIGNED IN" : "<i></i> LOCAL PROFILE · THIS DEVICE";
    if (user) {
      byId("auth-user-label").textContent = username ? "@" + username : "Otavelle member";
      setMessage("You're signed in. Your collection is still stored locally on this device; cloud backup will be added in a separate step.");
    } else {
      setMessage("");
    }
  };

  if (!url || !anonKey || !window.supabase?.createClient) {
    byId("auth-state-badge").textContent = "Setup needed";
    setMessage("Supabase is not connected yet. Add your project URL and publishable/anon key to assets/js/supabase-config.js, then complete the database and Edge Function setup in the README.", true);
    return;
  }
  client = window.supabase.createClient(url, anonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });

  signInForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = new FormData(signInForm);
    const identifier = String(data.get("identifier") || "").trim();
    const password = String(data.get("password") || "");
    setBusy(signInForm, true);
    setMessage("Signing in…");
    try {
      if (identifier.includes("@")) {
        const { error } = await client.auth.signInWithPassword({ email: identifier, password });
        if (error) throw error;
      } else {
        const response = await fetch(url.replace(/\/$/, "") + "/functions/v1/username-login", {
          method: "POST",
          headers: { "Content-Type": "application/json", apikey: anonKey, Authorization: "Bearer " + anonKey },
          body: JSON.stringify({ username: identifier, password })
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || !result.access_token || !result.refresh_token) {
          throw new Error("Username or password is incorrect. If you just registered, verify your email first.");
        }
        const { error } = await client.auth.setSession({
          access_token: result.access_token,
          refresh_token: result.refresh_token
        });
        if (error) throw error;
      }
    } catch (error) {
      setMessage(error.message || "Sign-in failed. Please try again.", true);
    } finally {
      setBusy(signInForm, false);
    }
  });

  signUpForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = new FormData(signUpForm);
    const username = String(data.get("username") || "").trim().toLowerCase();
    const email = String(data.get("email") || "").trim();
    const password = String(data.get("password") || "");
    if (!/^[a-z0-9_]{3,20}$/.test(username)) {
      setMessage("Username must be 3–20 characters using letters, numbers or underscores.", true);
      return;
    }
    setBusy(signUpForm, true);
    setMessage("Creating your account…");
    try {
      const { data: result, error } = await client.auth.signUp({
        email,
        password,
        options: {
          data: { username },
          emailRedirectTo: window.location.origin + window.location.pathname
        }
      });
      if (error) throw error;
      if (result.session) {
        setMessage("Account created and signed in. Your collection remains local until cloud backup is enabled.");
      } else {
        showMode("signin");
        setMessage("Account created! Check your email and tap the verification link before signing in.");
      }
    } catch (error) {
      const raw = String(error.message || "");
      setMessage(/duplicate|already|unique/i.test(raw)
        ? "That username or email may already be registered. Try signing in or choose another username."
        : raw || "Account creation failed. Please try again.", true);
    } finally {
      setBusy(signUpForm, false);
    }
  });

  byId("auth-forgot-password").addEventListener("click", async () => {
    const identifier = String(signInForm.elements.identifier.value || "").trim();
    if (!identifier.includes("@")) {
      setMessage("Enter the email address on your account to receive a password reset link.", true);
      return;
    }
    try {
      const { error } = await client.auth.resetPasswordForEmail(identifier, {
        redirectTo: window.location.origin + window.location.pathname
      });
      if (error) throw error;
      setMessage("If an account exists for that email, a password reset link has been sent.");
    } catch (error) {
      setMessage(error.message || "Could not request a password reset.", true);
    }
  });

  byId("auth-signout").addEventListener("click", async () => {
    const { error } = await client.auth.signOut();
    if (error) setMessage(error.message || "Could not sign out.", true);
    else {
      showMode("signin");
      setMessage("Signed out. Your saved collection on this device has not been changed.");
    }
  });

  client.auth.onAuthStateChange((event, session) => {
    if (event === "PASSWORD_RECOVERY") {
      signInForm.hidden = true;
      signUpForm.hidden = true;
      signedInPanel.hidden = true;
      byId("auth-update-password-form").hidden = false;
      byId("auth-description").textContent = "Choose a new password for your Otavelle account.";
      setMessage("Enter your new password below.");
      return;
    }
    renderSession(session);
  });
  byId("auth-update-password-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const password = String(new FormData(form).get("password") || "");
    if (password.length < 8) {
      setMessage("Your new password must be at least 8 characters.", true);
      return;
    }
    setBusy(form, true);
    try {
      const { error } = await client.auth.updateUser({ password });
      if (error) throw error;
      form.hidden = true;
      await client.auth.signOut();
      showMode("signin");
      setMessage("Password updated. You can now sign in with your new password.");
    } catch (error) {
      setMessage(error.message || "Could not update your password.", true);
    } finally {
      setBusy(form, false);
    }
  });
  client.auth.getSession().then(({ data }) => renderSession(data.session));
})();
