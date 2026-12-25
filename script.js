const gamesSection = document.querySelector(".games");
const categoriesSection = document.querySelector(".categories");
const promotionsSection = document.querySelector(".promotions");

const MOBILE_QUERY = window.matchMedia("(max-width: 767px)");
const swipers = {
    games: null,
    categories: null,
    promotions: null
};

function setupSwiperContainers() {
    [gamesSection, categoriesSection, promotionsSection].forEach((section) => {
        if (!section) return;
        if (!section.parentElement.classList.contains("swiper")) {
            const container = document.createElement("div");
            container.className = "swiper";
            section.parentNode.insertBefore(container, section);
            container.append(section);
        }
        section.classList.add("swiper-wrapper");
        section.querySelectorAll(".card-games, .card-categories, .card-promotions").forEach((card) => {
            card.classList.add("swiper-slide");
        });
    });
}

function unwrapSwiperContainers() {
    [gamesSection, categoriesSection, promotionsSection].forEach((section) => {
        if (!section) return;
        section.classList.remove("swiper-wrapper");
        section.querySelectorAll(".swiper-slide").forEach((card) => {
            card.classList.remove("swiper-slide");
        });
        if (section.parentElement?.classList.contains("swiper")) {
            const container = section.parentElement;
            container.replaceWith(section);
        }
    });
}

function initMobileSwipers() {
    if (typeof Swiper === "undefined") return;
    setupSwiperContainers();

    if (!swipers.games && gamesSection.querySelector(".card-games")) {
        swipers.games = new Swiper(gamesSection.parentElement, {
            slidesPerView: "auto",
            spaceBetween: 20,
            centeredSlides: true,
            loop: true
        });
    }

    if (!swipers.categories && categoriesSection.querySelector(".card-categories")) {
        swipers.categories = new Swiper(categoriesSection.parentElement, {
            slidesPerView: "auto",
            spaceBetween: 20,
            centeredSlides: true,
            loop: true
        });
    }

    if (!swipers.promotions && promotionsSection.querySelector(".card-promotions")) {
        swipers.promotions = new Swiper(promotionsSection.parentElement, {
            slidesPerView: "auto",
            spaceBetween: 20,
            centeredSlides: true,
            loop: true
        });
    }
}

function destroyMobileSwipers() {
    Object.keys(swipers).forEach((key) => {
        if (swipers[key]) {
            swipers[key].destroy(true, true);
            swipers[key] = null;
        }
    });
    unwrapSwiperContainers();
}

function syncSwipersWithViewport(event) {
    if (event.matches) {
        initMobileSwipers();
    } else {
        destroyMobileSwipers();
    }
}

function createGameCard(game, isPromotion) {
    const card = document.createElement("div");
    card.className = isPromotion
        ? "card-promotions swiper-slide"
        : "card-games swiper-slide";
    card.dataset.category = game.category;
    card.dataset.gameId = String(game.steam_appid);
    card.tabIndex = 0;
    card.setAttribute("role", "link");
    card.setAttribute("aria-label", `Открыть карточку игры ${game.name}`);

    const openGameCard = () => {
        window.location.href = `gamecard.html?id=${encodeURIComponent(game.steam_appid)}`;
    };
    card.addEventListener("click", (event) => {
        if (!event.target.closest("button")) openGameCard();
    });
    card.addEventListener("keydown", (event) => {
        if (event.key === "Enter" && !event.target.closest("button")) openGameCard();
    });

    const title = document.createElement("h2");
    title.textContent = game.name;
    title.className = "game-card-title";
    title.addEventListener("click", (event) => {
        event.stopPropagation();
        openGameCard();
    });

    const image = document.createElement("img");
    image.src = isPromotion ? game.promotion : game.image;
    image.alt = game.name;
    image.loading = "lazy";
    image.addEventListener("error", () => {
        const fallback = `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="368" viewBox="0 0 360 368">
            <rect width="360" height="368" rx="28" fill="#e8ebf2"/>
            <circle cx="180" cy="150" r="72" fill="#7657ff"/>
            <text x="180" y="170" text-anchor="middle" font-family="Segoe UI,Arial" font-size="72" font-weight="700" fill="white">G</text>
        </svg>`;
        image.src = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(fallback)}`;
        image.alt = `Обложка ${game.name}`;
    });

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
    button.type = "button";
    button.className = isPromotion ? "btn-promotions" : "btn-games";
    button.textContent = isPromotion ? "Перейти к игре" : "Добавить в корзину";
    if (!isPromotion) {
        button.addEventListener("click", () => {
            try {
                window.GameCart.add(game.steam_appid);
                button.textContent = "Добавлено";
                window.setTimeout(() => {
                    button.textContent = "Добавить в корзину";
                }, 1200);
            } catch (error) {
                console.error("Не удалось добавить игру в корзину:", error);
                button.textContent = "Ошибка сохранения";
            }
        });
    } else {
        button.addEventListener("click", () => {
            window.location.href = `gamecard.html?id=${encodeURIComponent(game.steam_appid)}`;
        });
    }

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
    details.append(button, wishlistButton);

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
        window.GameWishlist.refresh();

        const promotions = games.filter((game) => game.discount_percent > 0);
        if (promotions.length === 0) {
            const message = document.createElement("p");
            message.textContent = "Сейчас акций нет.";
            promotionsSection.replaceChildren(message);
        } else {
            promotionsSection.replaceChildren(...promotions.map((game) => createGameCard(game, true)));
        }
        window.GameWishlist.refresh();
    } catch (error) {
        console.error("Ошибка при загрузке игр:", error);
        [gamesSection, promotionsSection].forEach((section) => {
            const message = document.createElement("p");
            message.setAttribute("role", "alert");
            message.textContent = "Не удалось загрузить данные. Проверьте debit.json и запустите сайт через локальный сервер.";
            section.replaceChildren(message);
        });
    }

    setupSwiperContainers();
    syncSwipersWithViewport(MOBILE_QUERY);
}

MOBILE_QUERY.addEventListener("change", syncSwipersWithViewport);
document.querySelectorAll(".btn-categories").forEach((button) => {
    button.addEventListener("click", () => {
        const category = button.dataset.category;
        window.location.href = `categories.html?category=${encodeURIComponent(category)}`;
    });
});
loadGames();