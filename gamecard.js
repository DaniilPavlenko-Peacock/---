const section = document.querySelector(".game-card-section");

function createDetail(label, value) {
    const item = document.createElement("p");
    const title = document.createElement("strong");
    title.textContent = label;
    item.append(title, document.createTextNode(value));
    return item;
}

async function loadGameCard() {
    const gameId = new URLSearchParams(window.location.search).get("id");
    if (!gameId) {
        section.innerHTML = '<p class="game-card-error" role="alert">Игра не выбрана. Вернитесь в каталог.</p>';
        return;
    }

    try {
        const response = await fetch("debit.json");
        if (!response.ok) throw new Error(`Ошибка загрузки: ${response.status}`);

        const games = await response.json();
        const game = games.find((item) => String(item.steam_appid) === gameId);
        if (!game) {
            section.innerHTML = '<p class="game-card-error" role="alert">Игра не найдена.</p>';
            return;
        }

        document.title = `${game.name} - GameHub`;

        const card = document.createElement("article");
        card.className = "game-card";

        const image = document.createElement("img");
        image.className = "game-card-cover";
        image.src = game.image;
        image.alt = `Обложка игры ${game.name}`;
        image.addEventListener("error", () => {
            const fallback = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500" viewBox="0 0 400 500">
                <rect width="400" height="500" rx="28" fill="#e8ebf2"/>
                <circle cx="200" cy="210" r="92" fill="#7657ff"/>
                <text x="200" y="238" text-anchor="middle" font-family="Segoe UI,Arial" font-size="96" font-weight="700" fill="white">G</text>
            </svg>`;
            image.src = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(fallback)}`;
        });

        const info = document.createElement("div");
        info.className = "game-card-info";

        const title = document.createElement("h2");
        title.textContent = game.name;

        const description = document.createElement("p");
        description.className = "game-card-description";
        description.textContent = game.description || game.small_description;

        const meta = document.createElement("div");
        meta.className = "game-card-meta";
        meta.append(
            createDetail("Разработчик", game.developer || "Не указано"),
            createDetail("Издатель", game.publisher || "Не указано"),
            createDetail("Дата выхода", game.release_date || "Не указано"),
            createDetail("Категория", game.category || "Не указано")
        );

        const price = document.createElement("p");
        price.className = "game-card-price";
        if (game.discount_percent > 0) {
            const oldPrice = document.createElement("del");
            oldPrice.textContent = `${game.price} грн`;
            const newPrice = document.createElement("strong");
            newPrice.textContent = `${game.discount_price} грн`;
            price.append(oldPrice, newPrice);
        } else {
            price.textContent = game.price === 0 ? "Бесплатно" : `${game.price} грн`;
        }

        const actions = document.createElement("div");
        actions.className = "game-card-actions";

        const buyButton = document.createElement("button");
        buyButton.type = "button";
        buyButton.className = "btn-games";
        buyButton.textContent = "Добавить в корзину";
        buyButton.addEventListener("click", () => {
            try {
                window.GameCart.add(game.steam_appid);
                buyButton.textContent = "Добавлено";
            } catch (error) {
                console.error("Не удалось добавить игру в корзину:", error);
                buyButton.textContent = "Ошибка сохранения";
            }
        });

        const wishlistButton = document.createElement("button");
        wishlistButton.type = "button";
        wishlistButton.className = "btn-wishlist";
        wishlistButton.dataset.wishlistGameId = String(game.steam_appid);
        wishlistButton.addEventListener("click", () => {
            try {
                window.GameWishlist.toggle(game.steam_appid);
            } catch (error) {
                console.error("Не удалось обновить список желаемого:", error);
                wishlistButton.textContent = "Не удалось сохранить";
            }
        });

        const backLink = document.createElement("a");
        backLink.className = "game-card-back";
        backLink.href = "index.html#games";
        backLink.textContent = "Назад к каталогу";

        actions.append(buyButton, wishlistButton, backLink);
        info.append(title, description, meta, price, actions);
        card.append(image, info);
        section.replaceChildren(card);
        window.GameWishlist.refresh();
    } catch (error) {
        console.error("Ошибка при загрузке карточки игры:", error);
        section.innerHTML = '<p class="game-card-error" role="alert">Не удалось загрузить данные игры.</p>';
    }
}

loadGameCard();
