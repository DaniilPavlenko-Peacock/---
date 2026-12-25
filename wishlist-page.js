const wishlistSection = document.querySelector(".wishlist-section");
let wishlistGames = [];

function getWishlistPrice(game) {
    return game.discount_percent > 0 ? game.discount_price : game.price;
}

function createWishlistItem(game) {
    const item = document.createElement("article");
    item.className = "wishlist-item";

    const image = document.createElement("img");
    image.className = "wishlist-item-image";
    image.src = game.image;
    image.alt = `Обложка игры ${game.name}`;
    image.loading = "lazy";
    image.addEventListener("error", () => {
        const fallback = `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="220" viewBox="0 0 180 220">
            <rect width="180" height="220" rx="18" fill="#e8ebf2"/>
            <circle cx="90" cy="85" r="42" fill="#7657ff"/>
            <text x="90" y="100" text-anchor="middle" font-family="Segoe UI,Arial" font-size="44" font-weight="700" fill="white">G</text>
        </svg>`;
        image.src = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(fallback)}`;
        image.alt = `Обложка ${game.name}`;
    });

    const info = document.createElement("div");
    info.className = "wishlist-item-info";

    const title = document.createElement("h2");
    const gameLink = document.createElement("a");
    gameLink.href = `gamecard.html?id=${encodeURIComponent(game.steam_appid)}`;
    gameLink.textContent = game.name;
    title.append(gameLink);

    const description = document.createElement("p");
    description.className = "wishlist-item-description";
    description.textContent = game.small_description;

    const price = document.createElement("p");
    price.className = "wishlist-item-price";
    if (game.discount_percent > 0) {
        price.textContent = `${getWishlistPrice(game)} грн (скидка ${game.discount_percent}%)`;
    } else {
        price.textContent = game.price === 0 ? "Бесплатно" : `${game.price} грн`;
    }

    const actions = document.createElement("div");
    actions.className = "wishlist-item-actions";

    const addToCart = document.createElement("button");
    addToCart.type = "button";
    addToCart.className = "btn-games";
    addToCart.textContent = "Добавить в корзину";
    addToCart.addEventListener("click", () => {
        try {
            window.GameCart.add(game.steam_appid);
            addToCart.textContent = "Добавлено";
        } catch (error) {
            console.error("Не удалось добавить игру в корзину:", error);
            addToCart.textContent = "Не удалось сохранить";
        }
    });

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "wishlist-remove";
    remove.dataset.wishlistAction = "remove";
    remove.dataset.gameId = String(game.steam_appid);
    remove.textContent = "Убрать из списка";

    actions.append(addToCart, remove);
    info.append(title, description, price, actions);
    item.append(image, info);
    return item;
}

function renderWishlist() {
    const savedIds = new Set(window.GameWishlist.getItems());
    const games = wishlistGames.filter((game) => savedIds.has(String(game.steam_appid)));
    const missingIds = [...savedIds].filter((id) =>
        !wishlistGames.some((game) => String(game.steam_appid) === id)
    );
    if (missingIds.length > 0) window.GameWishlist.removeMany(missingIds);

    if (games.length === 0) {
        const empty = document.createElement("div");
        empty.className = "wishlist-empty";

        const message = document.createElement("p");
        message.textContent = "Список пока пуст. Добавляй игры из каталога, чтобы сохранить их на потом.";

        const catalogLink = document.createElement("a");
        catalogLink.className = "hero-button";
        catalogLink.href = "index.html#games";
        catalogLink.textContent = "Перейти в каталог";

        empty.append(message, catalogLink);
        wishlistSection.replaceChildren(empty);
        return;
    }

    const list = document.createElement("div");
    list.className = "wishlist-items";
    list.append(...games.map(createWishlistItem));
    wishlistSection.replaceChildren(list);
}

async function loadWishlistGames() {
    try {
        const response = await fetch("debit.json");
        if (!response.ok) throw new Error(`Не удалось загрузить игры: ${response.status}`);
        const games = await response.json();
        if (!Array.isArray(games)) throw new TypeError("debit.json должен содержать список игр.");
        wishlistGames = games;
        renderWishlist();
    } catch (error) {
        console.error("Не удалось загрузить список желаемого:", error);
        const message = document.createElement("p");
        message.className = "wishlist-error";
        message.setAttribute("role", "alert");
        message.textContent = "Не удалось загрузить список желаемого. Проверьте debit.json и запустите сайт через локальный сервер.";
        wishlistSection.replaceChildren(message);
    }
}

wishlistSection.addEventListener("click", (event) => {
    const button = event.target.closest("[data-wishlist-action='remove']");
    if (!button) return;
    try {
        window.GameWishlist.remove(button.dataset.gameId);
        renderWishlist();
    } catch (error) {
        console.error("Не удалось удалить игру из списка желаемого:", error);
        button.textContent = "Не удалось удалить";
    }
});

window.addEventListener("gamewishlistchange", renderWishlist);
loadWishlistGames();
