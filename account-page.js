(() => {
    const form = document.querySelector("#create-profile-form");
    const nameInput = document.querySelector("#profile-name");
    const status = document.querySelector("#account-status");
    const profileList = document.querySelector("#saved-profiles");
    const activeLabel = document.querySelector("#active-profile-label");
    const signOutButton = document.querySelector("#sign-out-button");

    function renderProfiles() {
        const profiles = window.GameAccount.getProfiles();
        const activeProfile = window.GameAccount.getActiveProfile();
        activeLabel.textContent = activeProfile
            ? `Активный профиль: ${activeProfile.name}. Корзина сохраняется отдельно для него.`
            : "Сейчас используется гостевая корзина.";
        signOutButton.hidden = !activeProfile;

        if (profiles.length === 0) {
            const empty = document.createElement("p");
            empty.textContent = "Сохранённых профилей пока нет.";
            profileList.replaceChildren(empty);
            return;
        }

        const entries = profiles.map((profile) => {
            const row = document.createElement("div");
            row.className = "saved-profile";

            const name = document.createElement("p");
            name.className = "saved-profile-name";
            name.textContent = profile.name === activeProfile?.name && profile.id === activeProfile?.id
                ? `${profile.name} — используется`
                : profile.name;

            const actions = document.createElement("div");
            actions.className = "saved-profile-actions";

            if (profile.id !== activeProfile?.id) {
                const activate = document.createElement("button");
                activate.type = "button";
                activate.className = "account-secondary";
                activate.dataset.profileAction = "activate";
                activate.dataset.profileId = profile.id;
                activate.textContent = "Использовать";
                actions.append(activate);
            }

            const remove = document.createElement("button");
            remove.type = "button";
            remove.className = "profile-delete";
            remove.dataset.profileAction = "remove";
            remove.dataset.profileId = profile.id;
            remove.textContent = "Удалить";
            actions.append(remove);
            row.append(name, actions);
            return row;
        });

        profileList.replaceChildren(...entries);
    }

    form.addEventListener("submit", (event) => {
        event.preventDefault();
        try {
            const profile = window.GameAccount.create(nameInput.value);
            status.textContent = profile.importedGuestCart
                ? `Профиль «${profile.name}» создан. Гостевая корзина и список желаемого сохранены в нём.`
                : `Профиль «${profile.name}» создан с отдельной пустой корзиной.`;
            form.reset();
            renderProfiles();
        } catch (error) {
            console.error("Не удалось создать профиль:", error);
            status.textContent = error instanceof RangeError
                ? error.message
                : "Не удалось сохранить профиль. Проверьте настройки хранения данных браузера.";
        }
    });

    profileList.addEventListener("click", (event) => {
        const button = event.target.closest("[data-profile-action]");
        if (!button) return;

        try {
            if (button.dataset.profileAction === "activate") {
                window.GameAccount.activate(button.dataset.profileId);
                status.textContent = "Профиль включён. Загружена его сохранённая корзина.";
            }
            if (button.dataset.profileAction === "remove") {
                const profile = window.GameAccount.getProfiles()
                    .find((item) => item.id === button.dataset.profileId);
                if (!profile || !window.confirm(`Удалить профиль «${profile.name}» и его корзину с этого браузера?`)) {
                    return;
                }
                window.GameAccount.remove(profile.id);
                status.textContent = `Профиль «${profile.name}» и его локальная корзина удалены.`;
            }
            renderProfiles();
        } catch (error) {
            console.error("Не удалось переключить профиль:", error);
            status.textContent = "Не удалось выполнить действие. Проверьте настройки хранения данных браузера.";
        }
    });

    signOutButton.addEventListener("click", () => {
        window.GameAccount.signOut();
        status.textContent = "Вы вышли из профиля. Корзина профиля сохранена и будет доступна после повторного выбора.";
        renderProfiles();
    });

    window.addEventListener("gameprofilechange", renderProfiles);
    renderProfiles();
})();
