const cartSection = document.querySelector(".cart-section");

function formatPrice(price) {
    return price === 0 ? "Бесплатно" : `${price} грн`;
}

function getCurrentPrice(game) {
    return game.discount_percent > 0 ? game.discount_price : game.price;
}

function createCartRow(game, quantity) {
    const row = document.createElement("article");
    row.className = "cart-item";
    row.dataset.gameId = String(game.steam_appid);

    const image = document.createElement("img");
    image.className = "cart-item-image";
    image.src = game.image;
    image.alt = `Обложка игры ${game.name}`;
    image.loading = "lazy";
    image.addEventListener("error", () => {
        const fallback = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="180" viewBox="0 0 160 180">
            <rect width="160" height="180" rx="18" fill="#e8ebf2"/>
            <circle cx="80" cy="72" r="36" fill="#7657ff"/>
            <text x="80" y="83" text-anchor="middle" font-family="Segoe UI,Arial" font-size="38" font-weight="700" fill="white">G</text>
        </svg>`;
        image.src = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(fallback)}`;
        image.alt = `Обложка ${game.name}`;
    });

    const details = document.createElement("div");
    details.className = "cart-item-details";

    const title = document.createElement("h2");
    const link = document.createElement("a");
    link.href = `gamecard.html?id=${encodeURIComponent(game.steam_appid)}`;
    link.textContent = game.name;
    title.append(link);

    const price = document.createElement("p");
    price.className = "cart-item-price";
    price.textContent = `${formatPrice(getCurrentPrice(game))} за игру`;

    const quantityControls = document.createElement("div");
    quantityControls.className = "cart-quantity";

    const decrease = document.createElement("button");
    decrease.type = "button";
    decrease.dataset.cartAction = "decrease";
    decrease.textContent = "−";
    decrease.setAttribute("aria-label", `Уменьшить количество ${game.name}`);

    const count = document.createElement("span");
    count.textContent = String(quantity);
    count.setAttribute("aria-label", `Количество: ${quantity}`);

    const increase = document.createElement("button");
    increase.type = "button";
    increase.dataset.cartAction = "increase";
    increase.textContent = "+";
    increase.setAttribute("aria-label", `Увеличить количество ${game.name}`);

    quantityControls.append(decrease, count, increase);

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "cart-remove";
    remove.dataset.cartAction = "remove";
    remove.textContent = "Удалить";

    const lineTotal = document.createElement("p");
    lineTotal.className = "cart-line-total";
    lineTotal.textContent = formatPrice(getCurrentPrice(game) * quantity);

    details.append(title, price, quantityControls, remove);
    row.append(image, details, lineTotal);
    return row;
}

async function loadCart() {
    try {
        const response = await fetch("debit.json");
        if (!response.ok) throw new Error(`Не удалось загрузить каталог игр: ${response.status}`);
        const games = await response.json();
        if (!Array.isArray(games)) throw new TypeError("debit.json должен содержать список игр.");

        const gameById = new Map(games.map((game) => [String(game.steam_appid), game]));
        const cartItems = window.GameCart.getItems();
        const rows = Object.entries(cartItems)
            .map(([id, quantity]) => ({ game: gameById.get(id), quantity, id }))
            .filter((item) => item.game);

        const missingIds = Object.keys(cartItems).filter((id) => !gameById.has(id));
        missingIds.forEach((id) => window.GameCart.remove(id));

        if (rows.length === 0) {
            const empty = document.createElement("div");
            empty.className = "cart-empty";

            const message = document.createElement("p");
            message.textContent = "Корзина пока пуста. Добавьте игру из каталога.";

            const catalogLink = document.createElement("a");
            catalogLink.className = "hero-button";
            catalogLink.href = "index.html#games";
            catalogLink.textContent = "Перейти к играм";

            empty.append(message, catalogLink);
            cartSection.replaceChildren(empty);
            return;
        }

        const itemsContainer = document.createElement("div");
        itemsContainer.className = "cart-items";
        itemsContainer.append(...rows.map(({ game, quantity }) => createCartRow(game, quantity)));

        const summary = document.createElement("aside");
        summary.className = "cart-summary";

        const total = rows.reduce(
            (sum, { game, quantity }) => sum + getCurrentPrice(game) * quantity,
            0
        );
        const totalLabel = document.createElement("p");
        totalLabel.className = "cart-total";
        totalLabel.textContent = `Итого: ${formatPrice(total)}`;

        const note = document.createElement("p");
        note.className = "cart-demo-note";
        note.textContent = "Демо-магазин: оформление заказа не списывает деньги.";

        const actions = document.createElement("div");
        actions.className = "cart-actions";

        const checkout = document.createElement("button");
        checkout.type = "button";
        checkout.className = "btn-games";
        checkout.dataset.cartAction = "checkout";
        checkout.textContent = "Оформить демо-заказ";

        const clear = document.createElement("button");
        clear.type = "button";
        clear.className = "cart-clear";
        clear.dataset.cartAction = "clear";
        clear.textContent = "Очистить корзину";

        actions.append(checkout, clear);
        summary.append(totalLabel, note, actions);
        cartSection.replaceChildren(itemsContainer, summary);
    } catch (error) {
        console.error("Ошибка при загрузке корзины:", error);
        const message = document.createElement("p");
        message.className = "cart-error";
        message.setAttribute("role", "alert");
        message.textContent = "Не удалось загрузить корзину. Проверьте debit.json и запустите сайт через локальный сервер.";
        cartSection.replaceChildren(message);
    }
}

cartSection.addEventListener("click", (event) => {
    const button = event.target.closest("[data-cart-action]");
    if (!button) return;

    try {
        const action = button.dataset.cartAction;
        const row = button.closest(".cart-item");
        const gameId = row?.dataset.gameId;
        const quantity = Number(row?.querySelector(".cart-quantity span")?.textContent);

        if (action === "increase" && gameId) window.GameCart.setQuantity(gameId, quantity + 1);
        if (action === "decrease" && gameId) {
            if (quantity <= 1) window.GameCart.remove(gameId);
            else window.GameCart.setQuantity(gameId, quantity - 1);
        }
        if (action === "remove" && gameId) window.GameCart.remove(gameId);
        if (action === "clear") window.GameCart.clear();
        if (action === "checkout") {
            window.GameCart.clear({ notify: false });
            const success = document.createElement("div");
            success.className = "cart-success";
            success.setAttribute("role", "status");
            success.textContent = "Демо-заказ оформлен! Оплата производилась. Спасибо за выбор GameHub.";
            cartSection.replaceChildren(success);
            return;
        }
    } catch (error) {
        console.error("Не удалось обновить корзину:", error);
        const message = document.createElement("p");
        message.className = "cart-error";
        message.setAttribute("role", "alert");
        message.textContent = "Не удалось обновить корзину. Проверьте, включено ли сохранение данных в браузере.";
        cartSection.prepend(message);
    }
});

window.addEventListener("gamecartchange", loadCart);
loadCart();
