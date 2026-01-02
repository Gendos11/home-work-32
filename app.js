const API_KEY = "761c18a9";
const API_URL = "https://www.omdbapi.com/";

const searchInput = document.querySelector("#searchInput");
const resultsGrid = document.querySelector("#results");
const statusEl = document.querySelector("#status");
const resultCountEl = document.querySelector("#resultCount");
const clearBtn = document.querySelector("#clearBtn");

const MIN_QUERY_LENGTH = 2;
const DEBOUNCE_MS = 400;

let debounceId;
let abortController;
let lastQuery = "";

const numberFormatter = new Intl.NumberFormat("uk-UA");

const setStatus = (state, message) => {
  statusEl.dataset.state = state;
  statusEl.textContent = "";

  if (state === "loading") {
    const spinner = document.createElement("span");
    spinner.className = "spinner";
    spinner.setAttribute("aria-hidden", "true");
    statusEl.appendChild(spinner);
  }

  statusEl.appendChild(document.createTextNode(message));
};

const setCount = (total) => {
  if (!total) {
    resultCountEl.textContent = "";
    return;
  }

  resultCountEl.textContent = `Знайдено: ${numberFormatter.format(total)}`;
};

const clearResults = () => {
  resultsGrid.innerHTML = "";
  setCount("");
};

const createPosterPlaceholder = (title) => {
  const placeholder = document.createElement("div");
  placeholder.className = "movie-poster";
  placeholder.textContent = title ? `Без постера: ${title}` : "Без постера";
  return placeholder;
};

const createPoster = (item) => {
  if (item.Poster && item.Poster !== "N/A") {
    const wrapper = document.createElement("div");
    wrapper.className = "movie-poster";

    const img = document.createElement("img");
    img.src = item.Poster;
    img.alt = `Постер ${item.Title}`;
    img.loading = "lazy";
    img.decoding = "async";
    img.addEventListener("error", () => {
      wrapper.replaceWith(createPosterPlaceholder(item.Title));
    });

    wrapper.appendChild(img);
    return wrapper;
  }

  return createPosterPlaceholder(item.Title);
};

const renderEmpty = (message) => {
  clearResults();
  const empty = document.createElement("div");
  empty.className = "empty-state";
  empty.textContent = message;
  resultsGrid.appendChild(empty);
};

const renderResults = (items, total) => {
  clearResults();
  setCount(total);

  items.forEach((item, index) => {
    const card = document.createElement("article");
    card.className = "movie-card";
    card.style.setProperty("--delay", `${index * 60}ms`);

    const poster = createPoster(item);

    const info = document.createElement("div");
    info.className = "movie-info";

    const title = document.createElement("h3");
    title.className = "movie-title";
    title.textContent = item.Title;

    const meta = document.createElement("div");
    meta.className = "movie-meta";

    const year = document.createElement("span");
    year.textContent = item.Year;

    const type = document.createElement("span");
    type.className = "type-chip";
    type.textContent = item.Type;

    meta.appendChild(year);
    meta.appendChild(type);

    info.appendChild(title);
    info.appendChild(meta);

    card.appendChild(poster);
    card.appendChild(info);
    resultsGrid.appendChild(card);
  });
};

const fetchMovies = async (query) => {
  if (API_KEY === "YOUR_OMDB_API_KEY") {
    setStatus("error", "Додайте ваш OMDb API ключ у файлі app.js.");
    renderEmpty("API ключ не вказано. Додайте ключ і повторіть запит.");
    return;
  }

  if (abortController) {
    abortController.abort();
  }

  abortController = new AbortController();

  try {
    const url = `${API_URL}?apikey=${API_KEY}&s=${encodeURIComponent(
      query
    )}&page=1`;

    const response = await fetch(url, { signal: abortController.signal });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();
    if (lastQuery !== query) {
      return;
    }

    if (data.Response === "False") {
      setStatus("empty", "Нічого не знайдено. Спробуйте інший запит.");
      renderEmpty("Немає результатів для цього запиту.");
      return;
    }

    setStatus("success", `Показуємо результати для "${query}".`);
    renderResults(data.Search, Number(data.totalResults));
  } catch (error) {
    if (error.name === "AbortError") {
      return;
    }

    setStatus("error", "Помилка під час запиту. Спробуйте ще раз.");
    renderEmpty("Не вдалося отримати дані. Перевірте з'єднання.");
  }
};

const handleInput = (event) => {
  const query = event.target.value.trim();
  lastQuery = query;

  clearTimeout(debounceId);

  if (query.length < MIN_QUERY_LENGTH) {
    if (abortController) {
      abortController.abort();
    }
    setStatus("idle", "Введіть мінімум 2 символи для пошуку.");
    clearResults();
    return;
  }

  setStatus("loading", "Шукаємо у базі OMDb...");
  debounceId = setTimeout(() => fetchMovies(query), DEBOUNCE_MS);
};

searchInput.addEventListener("input", handleInput);
clearBtn.addEventListener("click", () => {
  searchInput.value = "";
  searchInput.focus();
  lastQuery = "";
  if (abortController) {
    abortController.abort();
  }
  setStatus("idle", "Введіть мінімум 2 символи для пошуку.");
  clearResults();
});

setStatus("idle", "Введіть мінімум 2 символи для пошуку.");
