
(() => {
    "use strict";

    // ZENVCalendar | ZENVORT Technologies

    const monthYear = document.getElementById("monthYear");
    const calendarDays = document.getElementById("calendarDays");
    const prevMonth = document.getElementById("prevMonth");
    const nextMonth = document.getElementById("nextMonth");
    const addEventButton = document.getElementById("addEvent");
    const eventList = document.getElementById("eventList");
    const selectedDateLabel = document.getElementById("selectedDateLabel");
    const holidayList = document.getElementById("holidayList");

    if (!monthYear || !calendarDays) {
        console.error("ZenvCalendar: перевір index.html.");
        return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let currentDate = new Date(today);
    let selectedDate = new Date(today);
    let currentView = "month";
    let editingEventId = null;
    let selectedHolidayYear = 2026;

    let events = [];

    try {
        events = JSON.parse(
            localStorage.getItem("zenvCalendarEvents")
        ) || [];

        if (!Array.isArray(events)) events = [];
    } catch {
        events = [];
    }

    function saveEvents() {
        localStorage.setItem(
            "zenvCalendarEvents",
            JSON.stringify(events)
        );
    }

    function dateKey(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");
        return `${year}-${month}-${day}`;
    }

    function parseDate(value) {
        const [year, month, day] = value.split("-").map(Number);
        return new Date(year, month - 1, day);
    }

    function formatDate(date) {
        return date.toLocaleDateString("uk-UA", {
            day: "numeric",
            month: "long",
            year: "numeric"
        });
    }

    function sameDay(a, b) {
        return dateKey(a) === dateKey(b);
    }

    // ==================================
    // СВЯТА УКРАЇНИ: 2026–2030
    // ==================================

    const ukrainianHolidays = [];

    const easterDates = {
        2026: "2026-04-12",
        2027: "2027-05-02",
        2028: "2028-04-16",
        2029: "2029-04-08",
        2030: "2030-04-28"
    };

    function addHoliday(date, name) {
        ukrainianHolidays.push({ date, name });
    }

    function getNthWeekday(year, month, weekday, occurrence) {
        const first = new Date(year, month - 1, 1);
        const offset = (weekday - first.getDay() + 7) % 7;

        return new Date(
            year,
            month - 1,
            1 + offset + (occurrence - 1) * 7
        );
    }

    for (let year = 2026; year <= 2030; year++) {
        const fixedHolidays = [
            ["01-01", "🎆 Новий рік"],
            ["01-22", "🇺🇦 День Соборності України"],
            ["01-27", "День пам'яті жертв Голокосту"],
            ["01-29", "День пам'яті Героїв Крут"],
            ["02-20", "День Героїв Небесної Сотні"],
            ["03-08", "Міжнародний жіночий день"],
            ["03-14", "День українського добровольця"],
            ["04-26", "День Чорнобильської трагедії"],
            ["05-08", "День пам'яті та перемоги над нацизмом"],
            ["06-28", "🇺🇦 День Конституції України"],
            ["07-15", "День Української Державності"],
            ["08-24", "🇺🇦 День Незалежності України"],
            ["08-29", "День пам'яті захисників України"],
            ["10-01", "🇺🇦 День захисників і захисниць України"],
            ["10-27", "День української писемності та мови"],
            ["11-21", "День Гідності та Свободи"],
            ["12-06", "День Збройних Сил України"],
            ["12-25", "🎄 Різдво Христове"]
        ];

        fixedHolidays.forEach(([monthDay, name]) => {
            addHoliday(`${year}-${monthDay}`, name);
        });

        // Великдень
        const easter = parseDate(easterDates[year]);
        addHoliday(dateKey(easter), "🐣 Великдень");

        // Трійця — через 49 днів після Великодня
        const trinity = new Date(easter);
        trinity.setDate(trinity.getDate() + 49);
        addHoliday(dateKey(trinity), "🕊️ Трійця");

        // Третя неділя травня
        const memoryDay = getNthWeekday(year, 5, 0, 3);
        addHoliday(
            dateKey(memoryDay),
            "День пам'яті жертв політичних репресій"
        );

        // Четверта субота листопада
        const holodomorDay = getNthWeekday(year, 11, 6, 4);
        addHoliday(
            dateKey(holodomorDay),
            "🕯️ День пам'яті жертв Голодоморів"
        );
    }

    function getHoliday(date) {
        return ukrainianHolidays.find(
            holiday => holiday.date === dateKey(date)
        );
    }

    // ==================================
    // КАЛЕНДАР
    // ==================================

    function renderCalendar() {
        calendarDays.innerHTML = "";
        calendarDays.style.gridTemplateColumns =
            "repeat(7, minmax(0, 1fr))";

        if (currentView === "year") {
            renderYear();
        } else if (currentView === "day") {
            monthYear.textContent = formatDate(currentDate);
            renderDay(currentDate);
        } else if (currentView === "week") {
            renderWeek();
        } else {
            renderMonth();
        }
    }

    function createDayCell(date) {
        const cell = document.createElement("div");
        cell.className = "day";

        const number = document.createElement("span");
        number.textContent = date.getDate();
        cell.appendChild(number);

        if (sameDay(date, today)) {
            cell.classList.add("today");
        }

        if (sameDay(date, selectedDate)) {
            cell.classList.add("selected");
        }

        const holiday = getHoliday(date);

        if (holiday) {
            cell.classList.add("holiday");
            cell.title = holiday.name;
        }

        if (events.some(event => event.date === dateKey(date))) {
            cell.classList.add("has-event");
        }

        cell.addEventListener("click", () => {
            selectedDate = new Date(date);
            currentDate = new Date(date);
            renderCalendar();
            renderEvents();
        });

        return cell;
    }

    function renderMonth() {
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();

        monthYear.textContent = currentDate.toLocaleDateString(
            "uk-UA",
            { month: "long", year: "numeric" }
        );

        const firstDay = new Date(year, month, 1);
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const offset = (firstDay.getDay() + 6) % 7;

        for (let i = 0; i < offset; i++) {
            const empty = document.createElement("div");
            empty.className = "empty";
            calendarDays.appendChild(empty);
        }

        for (let day = 1; day <= daysInMonth; day++) {
            calendarDays.appendChild(
                createDayCell(new Date(year, month, day))
            );
        }
    }

    function renderWeek() {
        const start = new Date(currentDate);
        const weekday = (start.getDay() + 6) % 7;
        start.setDate(start.getDate() - weekday);

        const end = new Date(start);
        end.setDate(end.getDate() + 6);

        monthYear.textContent =
            start.toLocaleDateString("uk-UA", {
                day: "numeric",
                month: "short"
            }) + " — " +
            end.toLocaleDateString("uk-UA", {
                day: "numeric",
                month: "long",
                year: "numeric"
            });

        for (let i = 0; i < 7; i++) {
            const date = new Date(start);
            date.setDate(start.getDate() + i);
            calendarDays.appendChild(createDayCell(date));
        }
    }

    function renderDay(date) {
        calendarDays.appendChild(createDayCell(date));
    }

    function renderYear() {
        const year = currentDate.getFullYear();
        monthYear.textContent = year;

        calendarDays.style.gridTemplateColumns =
            "repeat(3, minmax(0, 1fr))";

        for (let month = 0; month < 12; month++) {
            const card = document.createElement("div");
            card.className = "event-card";

            const heading = document.createElement("h3");
            heading.textContent = new Date(year, month, 1)
                .toLocaleDateString("uk-UA", { month: "long" });

            const button = document.createElement("button");
            button.textContent = "Відкрити місяць";

            button.addEventListener("click", () => {
                currentDate = new Date(year, month, 1);
                selectedDate = new Date(year, month, 1);
                currentView = "month";
                updateViewButtons();
                renderCalendar();
                renderEvents();
            });

            card.append(heading, button);
            calendarDays.appendChild(card);
        }
    }

    // ==================================
    // ПЕРЕМИКАННЯ ДАТ
    // ==================================

    function changePeriod(amount) {
        if (currentView === "year") {
            currentDate.setFullYear(
                currentDate.getFullYear() + amount
            );
        } else if (currentView === "week") {
            currentDate.setDate(
                currentDate.getDate() + amount * 7
            );
        } else if (currentView === "day") {
            currentDate.setDate(
                currentDate.getDate() + amount
            );
        } else {
            currentDate.setMonth(
                currentDate.getMonth() + amount
            );
        }

        selectedDate = new Date(currentDate);
        renderCalendar();
        renderEvents();
    }

    prevMonth?.addEventListener("click", () => changePeriod(-1));
    nextMonth?.addEventListener("click", () => changePeriod(1));

    // ==================================
    // ВИГЛЯДИ КАЛЕНДАРЯ
    // ==================================

    function updateViewButtons() {
        document.querySelectorAll(".view-btn").forEach(button => {
            button.classList.toggle(
                "active",
                button.dataset.view === currentView
            );
        });
    }

    document.querySelectorAll(".view-btn").forEach(button => {
        button.addEventListener("click", () => {
            currentView = button.dataset.view;
            updateViewButtons();
            renderCalendar();
        });
    });

    // ==================================
    // МОЇ ПОДІЇ
    // ==================================

    function renderEvents() {
        if (!eventList) return;

        eventList.innerHTML = "";

        if (selectedDateLabel) {
            selectedDateLabel.textContent = formatDate(selectedDate);
        }

        const selectedEvents = events.filter(
            event => event.date === dateKey(selectedDate)
        );

        if (selectedEvents.length === 0) {
            const message = document.createElement("p");
            message.textContent = "На цю дату подій поки немає.";
            eventList.appendChild(message);
            return;
        }

        selectedEvents.forEach(event => {
            const card = document.createElement("div");
            card.className =
                "event-card color-" + (event.color || "green");

            const title = document.createElement("h3");
            title.textContent = event.title;

            const description = document.createElement("p");
            description.textContent = event.description || "";

            const actions = document.createElement("div");
            actions.className = "event-actions";

            const editButton = document.createElement("button");
            editButton.textContent = "Редагувати";
            editButton.addEventListener("click", () => {
                openModal(event.id);
            });

            const deleteButton = document.createElement("button");
            deleteButton.textContent = "Видалити";
            deleteButton.addEventListener("click", () => {
                events = events.filter(item => item.id !== event.id);
                saveEvents();
                renderCalendar();
                renderEvents();
            });

            actions.append(editButton, deleteButton);
            card.append(title, description, actions);
            eventList.appendChild(card);
        });
    }

    // ==================================
    // СВЯТА: СПИСОК ЗА РОКАМИ
    // ==================================

    function renderHolidays() {
        if (!holidayList) return;

        holidayList.innerHTML = "";

        const years = [2026, 2027, 2028, 2029, 2030];

        const yearContainer = document.createElement("div");
        yearContainer.className = "holiday-years";

        const holidaysContainer = document.createElement("div");
        holidaysContainer.className = "holiday-results";

        years.forEach(year => {
            const button = document.createElement("button");
            button.className = "holiday-year-button";

            if (year === selectedHolidayYear) {
                button.classList.add("active");
            }

            button.textContent = `${year} рік`;

            button.addEventListener("click", () => {
                selectedHolidayYear = year;
                renderHolidays();
            });

            yearContainer.appendChild(button);
        });

        const heading = document.createElement("h3");
        heading.className = "holiday-year-heading";
        heading.textContent = `Свята України — ${selectedHolidayYear} рік`;

        holidaysContainer.appendChild(heading);

        const selectedHolidays = ukrainianHolidays
            .filter(holiday => holiday.date.startsWith(
                String(selectedHolidayYear)
            ))
            .sort((a, b) => a.date.localeCompare(b.date));

        selectedHolidays.forEach(holiday => {
            const card = document.createElement("div");
            card.className = "holiday-card";

            const title = document.createElement("h3");
            title.textContent = holiday.name;

            const dateText = document.createElement("p");
            dateText.textContent = formatDate(
                parseDate(holiday.date)
            );

            card.append(title, dateText);
            holidaysContainer.appendChild(card);
        });

        holidayList.append(yearContainer, holidaysContainer);
    }

    // ==================================
    // ВІКНО ДОДАВАННЯ ПОДІЇ
    // ==================================

    function createModal() {
        let modal = document.getElementById("eventModal");

        if (modal) return modal;

        modal = document.createElement("div");
        modal.id = "eventModal";
        modal.className = "modal";

        modal.innerHTML = `
            <div class="modal-content">
                <h2 id="modalHeading">Нова подія</h2>

                <form id="eventForm">
                    <label for="eventTitle">Назва події</label>
                    <input id="eventTitle" type="text"
                        maxlength="80" required>

                    <label for="eventDescription">Опис</label>
                    <textarea id="eventDescription" rows="3"></textarea>

                    <label for="eventDate">Дата</label>
                    <input id="eventDate" type="date" required>

                    <label for="eventColor">Колір</label>
                    <select id="eventColor">
                        <option value="green">Зелений</option>
                        <option value="blue">Синій</option>
                        <option value="purple">Фіолетовий</option>
                        <option value="orange">Помаранчевий</option>
                    </select>

                    <div class="event-actions">
                        <button type="submit">Зберегти</button>
                        <button type="button" id="cancelEvent">
                            Скасувати
                        </button>
                    </div>
                </form>
            </div>
        `;

        document.body.appendChild(modal);

        modal.addEventListener("click", event => {
            if (event.target === modal) hideModal();
        });

        modal.querySelector("#cancelEvent")
            .addEventListener("click", hideModal);

        modal.querySelector("#eventForm")
            .addEventListener("submit", event => {
                event.preventDefault();

                const title = modal.querySelector("#eventTitle")
                    .value.trim();

                const description = modal
                    .querySelector("#eventDescription")
                    .value.trim();

                const date = modal.querySelector("#eventDate").value;
                const color = modal.querySelector("#eventColor").value;

                if (!title || !date) return;

                if (editingEventId !== null) {
                    const existing = events.find(
                        item => item.id === editingEventId
                    );

                    if (existing) {
                        existing.title = title;
                        existing.description = description;
                        existing.date = date;
                        existing.color = color;
                    }
                } else {
                    events.push({
                        id: Date.now(),
                        title,
                        description,
                        date,
                        color
                    });
                }

                selectedDate = parseDate(date);
                currentDate = new Date(selectedDate);

                saveEvents();
                hideModal();
                renderCalendar();
                renderEvents();
            });

        return modal;
    }

    function openModal(eventId = null) {
        const modal = createModal();

        const event = events.find(item => item.id === eventId);
        editingEventId = event ? event.id : null;

        modal.querySelector("#modalHeading").textContent =
            event ? "Редагувати подію" : "Нова подія";

        modal.querySelector("#eventTitle").value =
            event?.title || "";

        modal.querySelector("#eventDescription").value =
            event?.description || "";

        modal.querySelector("#eventDate").value =
            event?.date || dateKey(selectedDate);

        modal.querySelector("#eventColor").value =
            event?.color || "green";

        modal.classList.add("show");
        modal.querySelector("#eventTitle").focus();
    }

    function hideModal() {
        const modal = document.getElementById("eventModal");

        if (modal) modal.classList.remove("show");

        editingEventId = null;
    }

    addEventButton?.addEventListener("click", () => openModal());

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") hideModal();
    });

    // ==================================
    // ЗАПУСК
    // ==================================

    updateViewButtons();
    renderCalendar();
    renderEvents();
    renderHolidays();

    console.log("ZenvCalendar успішно запущено!");
})();
