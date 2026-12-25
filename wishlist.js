const WISHLIST_STORAGE_KEY = "gamehub-wishlist";
const WISHLIST_PROFILE_KEY = "gamehub-active-profile";

function getWishlistStorageKey() {
    const profileId = localStorage.getItem(WISHLIST_PROFILE_KEY);
    return profileId ? `${WISHLIST_STORAGE_KEY}:${profileId}` : WISHLIST_STORAGE_KEY;
}

function readWishlist() {
    try {
        const savedWishlist = localStorage.getItem(getWishlistStorageKey());
        if (!savedWishlist) return [];

        const parsedWishlist = JSON.parse(savedWishlist);
        if (!Array.isArray(parsedWishlist)) {
            throw new TypeError("Формат списка желаемого неверен.");
        }

        return [...new Set(parsedWishlist.filter((id) => /^\d+$/.test(String(id))).map(String))];
    } catch (error) {
        console.error("Не удалось прочитать список желаемого:", error);
        return [];
    }
}

function updateWishlistButtons() {
    const wishlist = new Set(readWishlist());
    document.querySelectorAll("[data-wishlist-game-id]").forEach((button) => {
        const isSaved = wishlist.has(button.dataset.wishlistGameId);
        button.textContent = isSaved ? "♥ В списке желаемого" : "♡ В список желаемого";
        button.setAttribute("aria-pressed", String(isSaved));
        button.classList.toggle("is-wishlisted", isSaved);
    });

    document.querySelectorAll(".wishlist-count").forEach((count) => {
        count.textContent = String(wishlist.size);
    });
    document.querySelectorAll(".wishlist-link").forEach((link) => {
        link.setAttribute("aria-label", `Список желаемого, игр: ${wishlist.size}`);
    });
}

function saveWishlist(wishlist) {
    localStorage.setItem(getWishlistStorageKey(), JSON.stringify([...new Set(wishlist)]));
    window.dispatchEvent(new CustomEvent("gamewishlistchange"));
}

window.GameWishlist = Object.freeze({
    getItems() {
        return readWishlist();
    },
    refresh() {
        updateWishlistButtons();
    },
    has(id) {
        return readWishlist().includes(String(id));
    },
    toggle(id) {
        const gameId = String(id);
        if (!/^\d+$/.test(gameId)) throw new TypeError("Некорректный идентификатор игры.");
        const wishlist = readWishlist();
        const index = wishlist.indexOf(gameId);
        const isSaved = index === -1;
        if (isSaved) wishlist.push(gameId);
        else wishlist.splice(index, 1);
        saveWishlist(wishlist);
        updateWishlistButtons();
        return isSaved;
    },
    remove(id) {
        const gameId = String(id);
        saveWishlist(readWishlist().filter((savedId) => savedId !== gameId));
        updateWishlistButtons();
    },
    removeMany(ids) {
        const idsToRemove = new Set(ids.map(String));
        saveWishlist(readWishlist().filter((savedId) => !idsToRemove.has(savedId)));
        updateWishlistButtons();
    },
    clear({ notify = true } = {}) {
        localStorage.setItem(getWishlistStorageKey(), "[]");
        if (notify) window.dispatchEvent(new CustomEvent("gamewishlistchange"));
        updateWishlistButtons();
    }
});

document.addEventListener("DOMContentLoaded", updateWishlistButtons);
window.addEventListener("gamewishlistchange", updateWishlistButtons);
window.addEventListener("gameprofilechange", updateWishlistButtons);
window.addEventListener("storage", (event) => {
    if (event.key?.startsWith(WISHLIST_STORAGE_KEY) || event.key === WISHLIST_PROFILE_KEY) {
        updateWishlistButtons();
        window.dispatchEvent(new CustomEvent("gamewishlistchange"));
    }
});
