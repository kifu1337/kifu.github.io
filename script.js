/*jslint browser */

const STORAGE_KEY = "feedbackFormData";
const FORM_HASH = "#feedback";
// Замените YOUR_FORM_ID на ID формы из личного кабинета formcarry.com
const FORM_URL = "https://formcarry.com/s/YOUR_FORM_ID";
const FIELD_NAMES = ["fio", "email", "phone", "organization", "message", "consent"];

const overlay = document.getElementById("overlay");
const openButton = document.getElementById("open-form");
const closeButton = document.getElementById("close-form");
const form = document.getElementById("feedback-form");
const submitButton = document.getElementById("submit");
const statusBox = document.getElementById("status");
const pageNotice = document.getElementById("page-notice");

function showMessage(box, text, type) {
    box.textContent = text;
    box.className = (
        type
        ? "notice " + type
        : "notice"
    );
}

function saveData() {
    const data = {};
    FIELD_NAMES.forEach(function (fieldName) {
        const field = form.elements[fieldName];
        data[fieldName] = (
            field.type === "checkbox"
            ? field.checked
            : field.value
        );
    });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function restoreData() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === null) {
        return;
    }
    const data = JSON.parse(saved);
    FIELD_NAMES.forEach(function (fieldName) {
        const field = form.elements[fieldName];
        if (data[fieldName] === undefined) {
            return;
        }
        if (field.type === "checkbox") {
            field.checked = data[fieldName];
        } else {
            field.value = data[fieldName];
        }
    });
}

function clearData() {
    localStorage.removeItem(STORAGE_KEY);
    form.reset();
}

function showForm(pushState) {
    overlay.hidden = false;
    document.body.classList.add("no-scroll");
    if (pushState) {
        window.history.pushState({form: true}, "", FORM_HASH);
    }
    form.elements.fio.focus();
}

function hideForm() {
    overlay.hidden = true;
    document.body.classList.remove("no-scroll");
    showMessage(statusBox, "");
    if (window.location.hash === FORM_HASH) {
        window.history.replaceState(
            null,
            "",
            window.location.pathname + window.location.search
        );
    }
    openButton.focus();
}

function closeForm() {
    if (window.history.state !== null && window.history.state.form) {
        window.history.back();
    } else {
        hideForm();
    }
}

function onSuccess() {
    clearData();
    showMessage(statusBox, "Сообщение отправлено. Спасибо!", "ok");
    showMessage(pageNotice, "Сообщение успешно отправлено.", "ok");
    window.setTimeout(closeForm, 1500);
}

function onError(text) {
    showMessage(statusBox, text, "error");
}

function sendForm(event) {
    event.preventDefault();
    const payload = {
        fio: form.elements.fio.value,
        email: form.elements.email.value,
        phone: form.elements.phone.value,
        organization: form.elements.organization.value,
        message: form.elements.message.value
    };
    submitButton.disabled = true;
    showMessage(statusBox, "Отправка...");
    showMessage(pageNotice, "");

    fetch(FORM_URL, {
        method: "POST",
        headers: {
            "Accept": "application/json",
            "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
    }).then(function (response) {
        return response.json();
    }).then(function (result) {
        if (result.code === 200) {
            onSuccess();
        } else {
            onError("Ошибка отправки: " + (
                result.message || "сервер отклонил запрос."
            ));
        }
    }).catch(function () {
        onError("Не удалось отправить форму. Проверьте соединение и попробуйте ещё раз.");
    }).finally(function () {
        submitButton.disabled = false;
    });
}

openButton.addEventListener("click", function () {
    showForm(true);
});

closeButton.addEventListener("click", closeForm);

overlay.addEventListener("click", function (event) {
    if (event.target === overlay) {
        closeForm();
    }
});

document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && !overlay.hidden) {
        closeForm();
    }
});

window.addEventListener("popstate", function () {
    if (window.location.hash === FORM_HASH) {
        showForm(false);
    } else {
        hideForm();
    }
});

form.addEventListener("input", saveData);
form.addEventListener("submit", sendForm);

restoreData();
if (window.location.hash === FORM_HASH) {
    showForm(false);
}
