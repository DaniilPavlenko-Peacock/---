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
    setupSwiperContainers();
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
        } else {
            promotionsSection.replaceChildren(...promotions.map((game) => createGameCard(game, true)));
        }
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
loadGames();