(() => {
    const PROFILES_KEY = "gamehub-profiles";
    const ACTIVE_PROFILE_KEY = "gamehub-active-profile";
    const CART_STORAGE_KEY = "gamehub-cart";
    const WISHLIST_STORAGE_KEY = "gamehub-wishlist";
    const accountLinks = document.querySelectorAll(".account-link");

    function getProfiles() {
        try {
            const profiles = JSON.parse(localStorage.getItem(PROFILES_KEY) || "[]");
            if (!Array.isArray(profiles)) throw new TypeError("Формат профилей неверен.");
            return profiles.filter((profile) =>
                profile &&
                typeof profile.id === "string" &&
                typeof profile.name === "string"
            );
        } catch (error) {
            console.error("Не удалось прочитать профили GameHub:", error);
            return [];
        }
    }

    function getActiveProfile() {
        const id = localStorage.getItem(ACTIVE_PROFILE_KEY);
        return getProfiles().find((profile) => profile.id === id) || null;
    }

    function notifyProfileChange() {
        window.dispatchEvent(new CustomEvent("gameprofilechange"));
        window.dispatchEvent(new CustomEvent("gamecartchange"));
        updateAccountLinks();
    }

    function updateAccountLinks() {
        const profile = getActiveProfile();
        accountLinks.forEach((link) => {
            link.textContent = profile ? profile.name : "Аккаунт";
            link.setAttribute(
                "aria-label",
                profile ? `Профиль: ${profile.name}` : "Создать или выбрать локальный профиль"
            );
            link.title = profile ? `Профиль: ${profile.name}` : "Создать или выбрать профиль";
        });
    }

    function createId() {
        if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
        const bytes = new Uint8Array(16);
        crypto.getRandomValues(bytes);
        return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
    }

    window.GameAccount = Object.freeze({
        getProfiles,
        getActiveProfile,
        create(name) {
            const cleanName = name.trim();
            if (!cleanName || cleanName.length > 40) {
                throw new RangeError("Имя профиля должно содержать от 1 до 40 символов.");
            }

            const profiles = getProfiles();
            const profile = {
                id: createId(),
                name: cleanName,
                createdAt: new Date().toISOString()
            };
            const isGuest = !localStorage.getItem(ACTIVE_PROFILE_KEY);
            const currentCart = isGuest ? window.GameCart.getItems() : {};
            const currentWishlist = isGuest ? window.GameWishlist.getItems() : [];

            localStorage.setItem(PROFILES_KEY, JSON.stringify([...profiles, profile]));
            localStorage.setItem(`${CART_STORAGE_KEY}:${profile.id}`, JSON.stringify(currentCart));
            localStorage.setItem(`${WISHLIST_STORAGE_KEY}:${profile.id}`, JSON.stringify(currentWishlist));
            localStorage.setItem(ACTIVE_PROFILE_KEY, profile.id);
            if (isGuest) {
                localStorage.removeItem(CART_STORAGE_KEY);
                localStorage.removeItem(WISHLIST_STORAGE_KEY);
            }
            notifyProfileChange();
            return { ...profile, importedGuestCart: isGuest };
        },
        activate(id) {
            const profile = getProfiles().find((item) => item.id === id);
            if (!profile) throw new Error("Профиль не найден.");
            localStorage.setItem(ACTIVE_PROFILE_KEY, profile.id);
            notifyProfileChange();
            return profile;
        },
        signOut() {
            localStorage.removeItem(ACTIVE_PROFILE_KEY);
            notifyProfileChange();
        },
        remove(id) {
            const profiles = getProfiles();
            if (!profiles.some((profile) => profile.id === id)) return;
            localStorage.setItem(
                PROFILES_KEY,
                JSON.stringify(profiles.filter((profile) => profile.id !== id))
            );
            localStorage.removeItem(`${CART_STORAGE_KEY}:${id}`);
            localStorage.removeItem(`${WISHLIST_STORAGE_KEY}:${id}`);
            if (localStorage.getItem(ACTIVE_PROFILE_KEY) === id) {
                localStorage.removeItem(ACTIVE_PROFILE_KEY);
            }
            notifyProfileChange();
        }
    });

    window.addEventListener("storage", (event) => {
        if (event.key === PROFILES_KEY || event.key === ACTIVE_PROFILE_KEY) updateAccountLinks();
    });

    updateAccountLinks();
})();
