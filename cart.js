const CART_STORAGE_KEY = "gamehub-cart";
const ACTIVE_PROFILE_KEY = "gamehub-active-profile";

function getCartStorageKey() {
    const profileId = localStorage.getItem(ACTIVE_PROFILE_KEY);
    return profileId ? `${CART_STORAGE_KEY}:${profileId}` : CART_STORAGE_KEY;
}

function readCart() {
    try {
        const savedCart = localStorage.getItem(getCartStorageKey());
        if (!savedCart) return {};

        const parsedCart = JSON.parse(savedCart);
        if (!parsedCart || typeof parsedCart !== "object" || Array.isArray(parsedCart)) {
            throw new TypeError("Формат сохранённой корзины неверен.");
        }

        return Object.fromEntries(
            Object.entries(parsedCart).filter(([id, quantity]) =>
                /^\d+$/.test(id) && Number.isSafeInteger(quantity) && quantity > 0
            )
        );
    } catch (error) {
        console.error("Не удалось прочитать сохранённую корзину:", error);
        return {};
    }
}

function saveCart(cart, notify = true) {
    localStorage.setItem(getCartStorageKey(), JSON.stringify(cart));
    if (notify) window.dispatchEvent(new CustomEvent("gamecartchange"));
}

function updateCartBadge() {
    const count = Object.values(readCart()).reduce((sum, quantity) => sum + quantity, 0);
    document.querySelectorAll(".cart-count").forEach((badge) => {
        badge.textContent = String(count);
    });
    document.querySelectorAll(".cart-button").forEach((button) => {
        button.setAttribute("aria-label", `Корзина, товаров: ${count}`);
    });
}

window.GameCart = Object.freeze({
    getItems() {
        return readCart();
    },
    getCount() {
        return Object.values(readCart()).reduce((sum, quantity) => sum + quantity, 0);
    },
    add(id) {
        const gameId = String(id);
        if (!/^\d+$/.test(gameId)) throw new TypeError("Некорректный идентификатор игры.");
        const cart = readCart();
        cart[gameId] = (cart[gameId] || 0) + 1;
        saveCart(cart);
        updateCartBadge();
        return cart[gameId];
    },
    setQuantity(id, quantity) {
        const gameId = String(id);
        if (!/^\d+$/.test(gameId)) throw new TypeError("Некорректный идентификатор игры.");
        if (!Number.isSafeInteger(quantity) || quantity < 1) {
            throw new RangeError("Количество игры должно быть положительным целым числом.");
        }
        const cart = readCart();
        cart[gameId] = quantity;
        saveCart(cart);
        updateCartBadge();
    },
    remove(id) {
        const cart = readCart();
        delete cart[String(id)];
        saveCart(cart);
        updateCartBadge();
    },
    clear({ notify = true } = {}) {
        saveCart({}, notify);
        updateCartBadge();
    }
});

document.addEventListener("DOMContentLoaded", updateCartBadge);
window.addEventListener("gamecartchange", updateCartBadge);
window.addEventListener("storage", (event) => {
    if (event.key?.startsWith(CART_STORAGE_KEY) || event.key === ACTIVE_PROFILE_KEY) {
        updateCartBadge();
        window.dispatchEvent(new CustomEvent("gamecartchange"));
    }
});
