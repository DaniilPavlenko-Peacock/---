const categoryList = document.querySelector(".category-page-list");
const categoryTitle = document.querySelector("#category-title");
const categoryDescription = document.querySelector("#category-description");

const categoryDefinitions = [
    {
        id: "cooperative",
        title: "Кооперативные",
        description: "Игры для совместного прохождения и игры с друзьями.",
        examples: ["Party"],
        tags: ["cooperative"]
    },
    {
        id: "military",
        title: "Военная тематика",
        description: "Военная техника, тактические бои и командные миссии.",
        examples: [],
        tags: ["military"]
    },
    {
        id: "constructor",
        title: "Конструкторы и строительство",
        description: "Создавай технику, механизмы и собственные конструкции.",
        examples: ["Constructor"]
    },
    {
        id: "rpg",
        title: "RPG",
        description: "Ролевые игры с развитием персонажа и большим игровым миром.",
        examples: ["RPG", "Action RPG"]
    },
    {
        id: "action",
        title: "Экшен",
        description: "Динамичные приключения и насыщенные сражения.",
        examples: ["Action", "Action RPG"]
    },
    {
        id: "simulation",
        title: "Симуляторы",
        description: "Игры, в которых можно попробовать себя в разных занятиях.",
        examples: ["Simulation"]
    },
    {
        id: "shooter",
        title: "Шутеры",
        description: "Игры, где важны меткость и тактические решения.",
        examples: ["Shooter"]
    },
    {
        id: "automation",
        title: "Автоматизация",
        description: "Строй производственные цепочки и развивай свою фабрику.",
        examples: ["Automation"]
    }
];

function getCategoryGames(games, category) {
    return games.filter((game) =>
        category.examples.includes(game.category) ||
        category.tags?.some((tag) => game.tags?.includes(tag))
    );
}

function renderCategoryList(games) {
    categoryTitle.textContent = "Категории игр";
    categoryDescription.textContent = "Выбери жанр или тематику, чтобы увидеть подходящие игры.";

    const cards = categoryDefinitions.map((category) => {
        const matchingGames = getCategoryGames(games, category);
        const card = document.createElement("article");
        card.className = "category-page-card";

        const title = document.createElement("h2");
        title.textContent = category.title;

        const description = document.createElement("p");
        description.textContent = category.description;

        const examples = document.createElement("p");
        examples.className = "category-examples";
        examples.textContent = matchingGames.length
            ? `Примеры: ${matchingGames.slice(0, 3).map((game) => game.name).join(", ")}`
            : "Пока нет игр в этой категории.";

        const link = document.createElement("a");
        link.href = `categories.html?category=${encodeURIComponent(category.id)}`;
        link.textContent = `Показать игры (${matchingGames.length})`;

        card.append(title, description, examples, link);
        return card;
    });

    categoryList.replaceChildren(...cards);
}

function createCategoryGameCard(game) {
    const card = document.createElement("article");
    card.className = "category-game-card";

    const image = document.createElement("img");
    image.src = game.image;
    image.alt = `Обложка игры ${game.name}`;
    image.loading = "lazy";
    image.addEventListener("error", () => {
        const fallback = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="340" viewBox="0 0 300 340">
            <rect width="300" height="340" rx="24" fill="#e8ebf2"/>
            <circle cx="150" cy="140" r="64" fill="#7657ff"/>
            <text x="150" y="160" text-anchor="middle" font-family="Segoe UI,Arial" font-size="64" font-weight="700" fill="white">G</text>
        </svg>`;
        image.src = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(fallback)}`;
        image.alt = `Обложка ${game.name}`;
    });

    const info = document.createElement("div");
    info.className = "category-game-info";

    const title = document.createElement("h2");
    const gameLink = document.createElement("a");
    gameLink.href = `gamecard.html?id=${encodeURIComponent(game.steam_appid)}`;
    gameLink.textContent = game.name;
    title.append(gameLink);

    const description = document.createElement("p");
    description.textContent = game.small_description;

    const price = document.createElement("p");
    price.className = "category-game-price";
    if (game.discount_percent > 0) {
        price.textContent = `${game.discount_price} грн (скидка ${game.discount_percent}%)`;
    } else {
        price.textContent = game.price === 0 ? "Бесплатно" : `${game.price} грн`;
    }

    const details = document.createElement("a");
    details.href = gameLink.href;
    details.textContent = "Открыть карточку игры";

    const addToCart = document.createElement("button");
    addToCart.type = "button";
    addToCart.className = "btn-games category-add-to-cart";
    addToCart.textContent = "Добавить в корзину";
    addToCart.addEventListener("click", () => {
        try {
            window.GameCart.add(game.steam_appid);
            addToCart.textContent = "Добавлено";
        } catch (error) {
            console.error("Не удалось добавить игру в корзину:", error);
            addToCart.textContent = "Ошибка сохранения";
        }
    });

    const addToWishlist = document.createElement("button");
    addToWishlist.type = "button";
    addToWishlist.className = "btn-wishlist";
    addToWishlist.dataset.wishlistGameId = String(game.steam_appid);
    addToWishlist.addEventListener("click", () => {
        try {
            window.GameWishlist.toggle(game.steam_appid);
        } catch (error) {
            console.error("Не удалось обновить список желаемого:", error);
            addToWishlist.textContent = "Не удалось сохранить";
        }
    });

    info.append(title, description, price, details, addToCart, addToWishlist);
    card.append(image, info);
    return card;
}

async function loadCategories() {
    try {
        const response = await fetch("debit.json");
        if (!response.ok) throw new Error(`Не удалось загрузить игры: ${response.status}`);

        const games = await response.json();
        if (!Array.isArray(games)) throw new TypeError("debit.json должен содержать список игр.");

        const selectedId = new URLSearchParams(window.location.search).get("category");
        if (!selectedId) {
            renderCategoryList(games);
            return;
        }

        const category = categoryDefinitions.find((item) => item.id === selectedId);
        if (!category) {
            categoryTitle.textContent = "Категория не найдена";
            categoryDescription.textContent = "Выберите категорию из списка.";
            renderCategoryList(games);
            return;
        }

        const matchingGames = getCategoryGames(games, category);
        categoryTitle.textContent = category.title;
        categoryDescription.textContent = `${category.description} Игры в категории: ${matchingGames.length}.`;
        const backLink = document.createElement("a");
        backLink.className = "category-back-link";
        backLink.href = "categories.html";
        backLink.textContent = "← Все категории";

        const cards = matchingGames.map(createCategoryGameCard);
        if (cards.length === 0) {
            const empty = document.createElement("p");
            empty.className = "category-empty";
            empty.textContent = "Пока нет игр в этой категории.";
            cards.push(empty);
        }
        categoryList.replaceChildren(backLink, ...cards);
        window.GameWishlist.refresh();
        document.title = `${category.title} - GameHub`;
    } catch (error) {
        console.error("Ошибка при загрузке категорий:", error);
        categoryList.replaceChildren();
        const message = document.createElement("p");
        message.className = "category-empty";
        message.setAttribute("role", "alert");
        message.textContent = "Не удалось загрузить категории. Проверьте debit.json и запустите сайт через локальный сервер.";
        categoryList.append(message);
    }
}

loadCategories();
