const gamesSection = document.querySelector(".games");
const promotionsSection = document.querySelector(".promotions");

function createGameCard(game, isPromotion) {
    const card = document.createElement("div");
    card.className = isPromotion ? "card-promotions" : "card-games";

    const title = document.createElement("h2");
    title.textContent = game.name;

    const image = document.createElement("img");
    image.src = isPromotion ? game.promotion : game.image;
    image.alt = game.name;
    image.loading = "lazy";

    const details = document.createElement("div");
    details.className = "game-details";

    const description = document.createElement("p");
    description.className = "game-description";
    description.textContent = game.small_description;
    details.append(description);

    const price = document.createElement("p");
    price.className = "game-price";
    if (isPromotion) {
        price.append("Цена: ");

        const originalPrice = document.createElement("del");
        originalPrice.textContent = `${game.price} грн`;

        const discountedPrice = document.createElement("strong");
        discountedPrice.textContent = `${game.discount_price} грн`;

        price.append(originalPrice, " ", discountedPrice);
    } else {
        price.textContent = `Цена: ${game.price} грн`;
    }
    details.append(price);

    if (isPromotion) {
        const discount = document.createElement("p");
        discount.className = "discount-percent";
        discount.textContent = `Скидка: ${game.discount_percent}%`;
        details.append(discount);
    }

    const button = document.createElement("button");
    button.className = isPromotion ? "btn-promotions" : "btn-games";
    button.textContent = isPromotion ? "Перейти к игре" : "Добавить в корзину";
    details.append(button);

    card.append(title, image, details);
    return card;
}

async function loadGames() {
    try {
        const response = await fetch("debit.json");
        if (!response.ok) {
            throw new Error(`Не удалось загрузить debit.json: ${response.status}`);
        }

        const games = await response.json();
        if (!Array.isArray(games) || !games.every((game) =>
            game &&
            typeof game.name === "string" &&
            typeof game.small_description === "string" &&
            typeof game.image === "string" &&
            typeof game.price === "number" &&
            typeof game.discount_percent === "number" &&
            typeof game.discount_price === "number" &&
            typeof game.promotion === "string"
        )) {
            throw new TypeError("debit.json должен содержать данные об играх и их скидках.");
        }

        gamesSection.replaceChildren(...games.map((game) => createGameCard(game, false)));

        const promotions = games.filter((game) => game.discount_percent > 0);
        if (promotions.length === 0) {
            const message = document.createElement("p");
            message.textContent = "Сейчас акций нет.";
            promotionsSection.replaceChildren(message);
            return;
        }

        promotionsSection.replaceChildren(...promotions.map((game) => createGameCard(game, true)));
    } catch (error) {
        console.error("Ошибка при загрузке игр:", error);
        [gamesSection, promotionsSection].forEach((section) => {
            const message = document.createElement("p");
            message.setAttribute("role", "alert");
            message.textContent = "Не удалось загрузить данные. Проверьте debit.json и запустите сайт через локальный сервер.";
            section.replaceChildren(message);
        });
    }
}

loadGames();