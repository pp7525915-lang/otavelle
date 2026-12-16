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

  let currentUsername = "";
  let activeUserId = "";
  let profileSyncBusy = false;
  let collectionSyncReady = false;
  let collectionSyncBusy = false;
  let collectionSyncPending = false;
  let collectionSyncTimer = null;
  let collectionReadyUserId = "";
  let collectionLoadPromise = null;
  let profileSyncPending = false;
  let pendingProfileUser = null;
  const PROFILE_KEY = "otavelle-v2-profile";
  const defaultProfile = () => ({displayName:"Guest profile",bio:"Your personal space in the Otavelle universe.",avatar:"default",equippedTitles:[],favoriteAnimeId:""});
  const readLocalProfile = () => { try { const profile={...defaultProfile(), ...(JSON.parse(localStorage.getItem(PROFILE_KEY) || "{}") || {})}; if(["✦","🌙","⚡","🌸","🔥","🐉","🎧","✨"].includes(profile.avatar))profile.avatar="default"; return profile; } catch { return defaultProfile(); } };
  const writeLocalProfile = (profile) => { localStorage.setItem(PROFILE_KEY, JSON.stringify({...defaultProfile(), ...profile})); };
  const hasLocalCustomProfile = (p) => Boolean((p.displayName && p.displayName !== "Guest profile") || (p.bio && p.bio !== "Your personal space in the Otavelle universe.") || (p.avatar && p.avatar !== "default") || p.favoriteAnimeId || (Array.isArray(p.equippedTitles) && p.equippedTitles.length));
  const renderIdentity = (user) => {
    const profile = readLocalProfile();
    const profileName = byId("account-display-name");
    const profileBio = byId("account-bio");
    const profileAvatar = byId("account-avatar");
    const profileMode = document.querySelector("#account-view .account-mode");
    if (profileName) profileName.textContent = profile.displayName && profile.displayName !== "Guest profile" ? profile.displayName : (user ? (currentUsername ? "@" + currentUsername : "Otavelle member") : "Guest profile");
    if (profileBio) profileBio.textContent = profile.bio || "Your personal space in the Otavelle universe.";
    if (profileAvatar) profileAvatar.innerHTML = `<img src="./assets/avatars/${/^[a-z0-9-]+$/.test(profile.avatar||"")?profile.avatar:"default"}.svg" alt="">`;
    if (profileMode) profileMode.innerHTML = user ? "<i></i> OTAVELLE ACCOUNT · SIGNED IN" : "<i></i> LOCAL PROFILE · THIS DEVICE";
    const label = byId("auth-user-label");
    if (label) label.textContent = currentUsername ? "@" + currentUsername : "Otavelle member";
  };
  const loadCloudProfile = async (user) => {
    if (!user) return;
    if (profileSyncBusy) { if (activeUserId !== user.id) pendingProfileUser = user; return; }
    profileSyncBusy = true;
    try {
      const {data, error} = await client.from("profiles")
        .select("username, display_name, bio, avatar, favorite_anime_id, equipped_titles")
        .eq("id", user.id).maybeSingle();
      if (error) throw error;
      if (activeUserId !== user.id) return;
      if (!data) throw new Error("Your account profile record is missing. Please contact Otavelle support.");
      currentUsername = String(data.username || "").trim();
      const profileOwnerKey = "otavelle-v2-profile-owner";
      const previousOwner = localStorage.getItem(profileOwnerKey);
      if (previousOwner && previousOwner !== user.id) writeLocalProfile(defaultProfile());
      if (!previousOwner) localStorage.setItem(profileOwnerKey, user.id);
      const local = readLocalProfile();
      const cloudHasProfile = data.display_name !== null || data.bio !== null || data.avatar !== null || data.favorite_anime_id !== null || data.equipped_titles !== null;
      let merged;
      if (cloudHasProfile) {
        merged = {
          ...local,
          displayName: data.display_name ?? "Guest profile",
          bio: data.bio ?? "Your personal space in the Otavelle universe.",
          avatar: data.avatar ?? "default",
          favoriteAnimeId: data.favorite_anime_id ?? "",
          equippedTitles: Array.isArray(data.equipped_titles) ? data.equipped_titles.filter(x => typeof x === "string").slice(0,3) : []
        };
      } else {
        merged = local;
        const hasCustom = hasLocalCustomProfile(local);
        if (hasCustom) {
          const {error:saveError} = await client.from("profiles").update({
            display_name: local.displayName === "Guest profile" ? null : local.displayName,
            bio: local.bio === "Your personal space in the Otavelle universe." ? null : local.bio,
            avatar: local.avatar === "default" ? null : local.avatar,
            favorite_anime_id: local.favoriteAnimeId || null,
            equipped_titles: local.equippedTitles?.length ? local.equippedTitles.slice(0,3) : null
          }).eq("id", user.id);
          if (saveError) throw saveError;
        }
      }
      writeLocalProfile(merged);
      localStorage.setItem(profileOwnerKey, user.id);
      window.dispatchEvent(new CustomEvent("otavelle:cloud-profile-loaded"));
      renderIdentity(user);
      if (window.renderAccountProfile) window.renderAccountProfile();
    } catch (error) {
      console.error("Otavelle profile sync failed:", error);
      setMessage("You're signed in, but your profile couldn't be loaded from the cloud. Your saved profile on this device is safe. " + (error.message || ""), true);
      renderIdentity(user);
    } finally {
      profileSyncBusy = false;
      if (pendingProfileUser) { const nextUser = pendingProfileUser; pendingProfileUser = null; queueMicrotask(() => loadCloudProfile(nextUser)); }
      else if (profileSyncPending) { profileSyncPending = false; queueMicrotask(syncLocalProfile); }
    }
  };
  const syncLocalProfile = async () => {
    const userId = activeUserId;
    if (!userId || !client) return;
    if (profileSyncBusy) { profileSyncPending = true; return; }
    profileSyncBusy = true;
    try {
      const p = readLocalProfile();
      const {error} = await client.from("profiles").update({
        display_name: p.displayName === "Guest profile" ? null : p.displayName,
        bio: p.bio === "Your personal space in the Otavelle universe." ? null : p.bio,
        avatar: p.avatar === "default" ? null : p.avatar,
        favorite_anime_id: p.favoriteAnimeId || null,
        equipped_titles: p.equippedTitles?.length ? p.equippedTitles.slice(0,3) : null
      }).eq("id", userId);
      if (error) throw error;
      setMessage("Profile saved to your Otavelle account.");
    } catch (error) {
      setMessage("Your profile is saved on this device, but cloud sync failed: " + (error.message || "Please try again."), true);
    } finally {
      profileSyncBusy = false;
      if (profileSyncPending) { profileSyncPending = false; queueMicrotask(syncLocalProfile); }
    }
  };
  const COLLECTION_KEY = "otavelle-v2-progress";
  const COLLECTION_OWNER_KEY = "otavelle-v2-progress-owner";
  const readLocalCollection = () => {
    try { const value = JSON.parse(localStorage.getItem(COLLECTION_KEY) || "{}"); return value && typeof value === "object" && !Array.isArray(value) ? value : {}; }
    catch { return {}; }
  };
  const mergeCollection = (cloud, local) => {
    const merged = {...(cloud || {})};
    for (const [id, localRecord] of Object.entries(local || {})) {
      if (!localRecord || typeof localRecord !== "object") continue;
      const cloudRecord = merged[id];
      if (!cloudRecord || typeof cloudRecord !== "object") { merged[id] = localRecord; continue; }
      const watchedEpisodes = [...new Set([...(cloudRecord.watchedEpisodes || []), ...(localRecord.watchedEpisodes || [])].map(Number).filter(n => Number.isInteger(n) && n > 0))].sort((a,b)=>a-b);
      const watchedBySeason = {...(cloudRecord.watchedBySeason || {})};
      for (const [seasonId, episodes] of Object.entries(localRecord.watchedBySeason || {})) {
        watchedBySeason[seasonId] = [...new Set([...(watchedBySeason[seasonId] || []), ...(Array.isArray(episodes) ? episodes : [])].map(Number).filter(n => Number.isInteger(n) && n > 0))].sort((a,b)=>a-b);
      }
      merged[id] = {...cloudRecord, ...localRecord, watchedEpisodes, watchedBySeason};
    }
    return merged;
  };
  const loadCloudCollection = async (user) => {
    if (!user || !client) return;
    if (collectionReadyUserId === user.id && collectionSyncReady) return;
    if (collectionLoadPromise) return collectionLoadPromise;
    collectionLoadPromise = (async () => {
      collectionSyncReady = false;
      const previousOwner = localStorage.getItem(COLLECTION_OWNER_KEY);
      if (previousOwner && previousOwner !== user.id) localStorage.setItem(COLLECTION_KEY, "{}");
      const local = readLocalCollection();
      const {data, error} = await client.from("user_collections").select("progress").eq("user_id", user.id).maybeSingle();
      if (error) throw error;
      let progress;
      if (data) {
        const cloud = data.progress && typeof data.progress === "object" && !Array.isArray(data.progress) ? data.progress : {};
        progress = previousOwner === user.id ? mergeCollection(cloud, local) : cloud;
      } else { progress = local; }
      const {error:saveError} = await client.from("user_collections").upsert({user_id:user.id, progress, updated_at:new Date().toISOString()}, {onConflict:"user_id"});
      if (saveError) throw saveError;
      if (activeUserId !== user.id) return;
      localStorage.setItem(COLLECTION_KEY, JSON.stringify(progress));
      localStorage.setItem(COLLECTION_OWNER_KEY, user.id);
      collectionReadyUserId = user.id;
      collectionSyncReady = true;
      window.dispatchEvent(new CustomEvent("otavelle:cloud-progress-loaded"));
      setMessage("Your watchlist and episode progress are backed up to your account.");
    })().catch(error => {
      collectionSyncReady = false;
      console.error("Otavelle collection sync failed:", error);
      setMessage("Your collection is still saved on this device, but cloud backup could not load: " + (error.message || "Please try again."), true);
    }).finally(() => { collectionLoadPromise = null; });
    return collectionLoadPromise;
  };
  const syncCloudCollection = async () => {
    const userId = activeUserId;
    if (!userId || !client || !collectionSyncReady || collectionReadyUserId !== userId) return false;
    if (collectionSyncBusy) { collectionSyncPending = true; return false; }
    collectionSyncBusy = true;
    try {
      const {error} = await client.from("user_collections").upsert({user_id:userId, progress:readLocalCollection(), updated_at:new Date().toISOString()}, {onConflict:"user_id"});
      if (error) throw error;
      return true;
    } catch (error) {
      console.error("Otavelle collection backup failed:", error);
      setMessage("Your latest changes are saved on this device, but cloud backup failed. Keep Otavelle open and try again.", true);
      return false;
    } finally {
      collectionSyncBusy = false;
      if (collectionSyncPending) { collectionSyncPending = false; queueMicrotask(syncCloudCollection); }
    }
  };
  const queueCollectionSync = () => {
    if (!activeUserId || !collectionSyncReady) return;
    clearTimeout(collectionSyncTimer);
    collectionSyncTimer = setTimeout(syncCloudCollection, 500);
  };
  window.addEventListener("otavelle:progress-updated", queueCollectionSync);
  window.addEventListener("online", queueCollectionSync);
  window.OtavelleAuth = {
    getUsername: () => currentUsername,
    syncProfile: syncLocalProfile,
    syncCollection: syncCloudCollection,
    getUser: () => activeUserId
  };
  window.addEventListener("otavelle:profile-updated", () => { if (activeUserId) syncLocalProfile(); });
  const renderSession = (session) => {
    const user = session?.user;
    const nextUserId = user?.id || "";
    if (nextUserId !== activeUserId) {
      collectionSyncReady = false;
      collectionReadyUserId = "";
      collectionSyncPending = false;
      clearTimeout(collectionSyncTimer);
      currentUsername = "";
      if (user) {
        const owner = localStorage.getItem("otavelle-v2-profile-owner");
        if (owner && owner !== user.id) writeLocalProfile(defaultProfile());
      }
    }
    activeUserId = nextUserId;
    if (!user) currentUsername = "";
    byId("auth-state-badge").textContent = user ? "Signed in" : "Guest";
    const verification = byId("account-email-verification");
    if (verification) {
      const verified = Boolean(user?.email_confirmed_at || user?.confirmed_at);
      verification.textContent = verified ? "Verified" : "Not verified";
      verification.classList.toggle("is-verified", verified);
      verification.classList.toggle("is-unverified", !verified);
    }
    byId("account-auth-title").textContent = user ? "Your Otavelle account" : "Sign in or create an account";
    byId("auth-description").textContent = user ? "Your Otavelle account syncs your profile, watchlist, movie status and watched episodes across devices." : "Sign in to back up your anime and movie journey to your Otavelle account.";
    signedInPanel.hidden = !user;
    signInForm.hidden = Boolean(user) || mode !== "signin";
    signUpForm.hidden = Boolean(user) || mode !== "signup";
    renderIdentity(user);
    if (user) {
      setMessage("You're signed in. Your profile syncs with your account; your watch collection remains safely on this device for now.");
      queueMicrotask(() => loadCloudProfile(user).then(() => loadCloudCollection(user)));
    } else setMessage("");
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
        setMessage("Account created and signed in. Otavelle is preparing your cloud collection backup.");
      } else {
        showMode("signin");
        setMessage("Account created! Check your email and tap the verification link before signing in.");
      }
    } catch (error) {
      const raw = String(error.message || "");
      const diagnostic = [raw, error.code, error.details, error.hint].filter(Boolean).join(" ").toLowerCase();
      const usernameConflict = /profiles_username_lower_unique|username.{0,40}(duplicate|already|taken|unique)|duplicate key.{0,80}username/i.test(diagnostic);
      const emailConflict = /email_exists|user_already_exists|email.{0,40}(already|registered|exists)/i.test(diagnostic);
      const genericConflict = /duplicate|already|unique/i.test(diagnostic);
      const genericSignupFailure = /database error saving new user/i.test(diagnostic);
      const friendlyMessage = usernameConflict
        ? "That username is already taken. Please choose another one."
        : emailConflict
          ? "An account may already exist with this email. Try signing in or use another email."
          : genericConflict
            ? "That username or email may already be registered. Try signing in or choose another username."
            : genericSignupFailure
              ? "We couldn't create the account. The username may already be taken—try another one. If it still fails, check your email or try again shortly."
              : raw || "Account creation failed. Please try again.";
      setMessage(friendlyMessage, true);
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

  const securityToggle = byId("account-security-toggle");
  const securityControls = byId("account-security-controls");
  securityToggle?.addEventListener("click", () => {
    const opening = securityControls.hidden;
    securityControls.hidden = !opening;
    securityToggle.setAttribute("aria-expanded", String(opening));
    securityToggle.setAttribute("aria-label", opening ? "Close email and password settings" : "Open email and password settings");
    securityToggle.title = opening ? "Close security settings" : "Manage email and password";
    securityToggle.textContent = opening ? "×" : "⚙";
  });

  const changeEmailForm = byId("auth-change-email-form");
  changeEmailForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const email = String(new FormData(changeEmailForm).get("email") || "").trim();
    if (!email || !email.includes("@")) {
      setMessage("Enter a valid email address.", true);
      return;
    }
    setBusy(changeEmailForm, true);
    setMessage("Requesting email change…");
    try {
      const { error } = await client.auth.updateUser({ email });
      if (error) throw error;
      changeEmailForm.reset();
      setMessage("Email change requested. Check your inbox for the confirmation link from Supabase.");
    } catch (error) {
      setMessage(error.message || "Could not request an email change. Please try again.", true);
    } finally {
      setBusy(changeEmailForm, false);
    }
  });

  const changePasswordForm = byId("auth-change-password-form");
  changePasswordForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = new FormData(changePasswordForm);
    const password = String(data.get("password") || "");
    const confirmation = String(data.get("confirmPassword") || "");
    if (password.length < 8) {
      setMessage("Your new password must be at least 8 characters.", true);
      return;
    }
    if (password !== confirmation) {
      setMessage("The passwords do not match. Please try again.", true);
      return;
    }
    setBusy(changePasswordForm, true);
    setMessage("Updating your password…");
    try {
      const { error } = await client.auth.updateUser({ password });
      if (error) throw error;
      changePasswordForm.reset();
      setMessage("Your password has been updated successfully.");
    } catch (error) {
      setMessage(error.message || "Could not update your password. Please try again.", true);
    } finally {
      setBusy(changePasswordForm, false);
    }
  });

  byId("auth-signout").addEventListener("click", async () => {
    if (activeUserId && !collectionSyncReady) {
      setMessage("Please wait for your cloud collection to finish loading before signing out.", true);
      return;
    }
    if (activeUserId && !(await syncCloudCollection())) {
      setMessage("Your latest collection changes could not be backed up. Please check your connection and try signing out again.", true);
      return;
    }
    const { error } = await client.auth.signOut();
    if (error) setMessage(error.message || "Could not sign out.", true);
    else {
      showMode("signin");
      setMessage("Signed out. Your cloud-backed collection will be restored next time you sign in.");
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
