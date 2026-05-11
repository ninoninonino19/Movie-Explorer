// ============================================
// MOVIE EXPLORER - COMPLETE WORKING VERSION
// ============================================
const TMDB_API_KEY = '1f4cced73cccc2eae8bbd73c7d8cfe4f';
const OMDB_API_KEY = 'a9045b70';

// DOM Elements
const movieInput = document.getElementById('movieInput');
const searchBtn = document.getElementById('searchBtn');
const yearFilter = document.getElementById('yearFilter');
const ratingFilter = document.getElementById('ratingFilter');
const clearFiltersBtn = document.getElementById('clearFiltersBtn');
const moviesGrid = document.getElementById('moviesGrid');
const errorMessage = document.getElementById('errorMessage');
const errorText = document.getElementById('errorText');
const loadingSpinner = document.getElementById('loadingSpinner');
const resultsStats = document.getElementById('resultsStats');
const loadMoreContainer = document.getElementById('loadMoreContainer');
const loadMoreBtn = document.getElementById('loadMoreBtn');
const themeToggle = document.getElementById('themeToggle');
const homeSections = document.getElementById('homeSections');
const searchResults = document.getElementById('searchResults');
const filtersSection = document.getElementById('filtersSection');
const backToHomeBtn = document.getElementById('backToHomeBtn');
const modal = document.getElementById('movieModal');
const trendingGrid = document.getElementById('trendingGrid');
const recentGrid = document.getElementById('recentGrid');

// State
let currentSearch = '';
let currentPage = 1;
let totalResults = 0;
let currentMovies = [];

// ============================================
// THEME MANAGEMENT
// ============================================

function initTheme() {
    const savedTheme = localStorage.getItem('movieTheme') || 'light';
    document.body.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);
}

function updateThemeIcon(theme) {
    if (!themeToggle) return;
    const icon = themeToggle.querySelector('i');
    if (icon) {
        icon.className = theme === 'light' ? 'fas fa-moon' : 'fas fa-sun';
    }
}

function toggleTheme() {
    const currentTheme = document.body.getAttribute('data-theme');
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    document.body.setAttribute('data-theme', newTheme);
    localStorage.setItem('movieTheme', newTheme);
    updateThemeIcon(newTheme);
}

if (themeToggle) {
    themeToggle.addEventListener('click', toggleTheme);
}

// ============================================
// TMDB API - REAL TRENDING & RECENT MOVIES
// ============================================

async function fetchTrendingMovies() {
    try {
        const url = `https://api.themoviedb.org/3/trending/movie/day?api_key=${TMDB_API_KEY}&language=en-US`;
        const response = await fetch(url);
        const data = await response.json();
        return data.results ? data.results.slice(0, 12) : [];
    } catch (error) {
        console.error('Error fetching trending:', error);
        return [];
    }
}

async function fetchRecentMovies() {
    const currentYear = new Date().getFullYear();
    try {
        const url = `https://api.themoviedb.org/3/discover/movie?api_key=${TMDB_API_KEY}&language=en-US&sort_by=release_date.desc&primary_release_date.gte=2024-01-01&primary_release_date.lte=${currentYear}-12-31&page=1`;
        const response = await fetch(url);
        const data = await response.json();
        return data.results ? data.results.slice(0, 12) : [];
    } catch (error) {
        console.error('Error fetching recent:', error);
        return [];
    }
}

async function getMovieDetails(tmdbMovie) {
    try {
        const year = tmdbMovie.release_date ? tmdbMovie.release_date.split('-')[0] : '';
        const searchUrl = `https://www.omdbapi.com/?t=${encodeURIComponent(tmdbMovie.title)}&y=${year}&apikey=${OMDB_API_KEY}`;
        const response = await fetch(searchUrl);
        const data = await response.json();
        
        return {
            imdbID: data.imdbID || tmdbMovie.id,
            Title: tmdbMovie.title,
            Year: year || 'N/A',
            Poster: tmdbMovie.poster_path 
                ? `https://image.tmdb.org/t/p/w500${tmdbMovie.poster_path}`
                : 'N/A',
            imdbRating: data.imdbRating || 'N/A',
            Plot: data.Plot || 'No plot available',
            Director: data.Director || 'N/A',
            Actors: data.Actors || 'N/A',
            Runtime: data.Runtime || 'N/A',
            Genre: data.Genre || 'N/A',
            Released: data.Released || 'N/A'
        };
    } catch (error) {
        return {
            imdbID: tmdbMovie.id,
            Title: tmdbMovie.title,
            Year: tmdbMovie.release_date ? tmdbMovie.release_date.split('-')[0] : 'N/A',
            Poster: tmdbMovie.poster_path 
                ? `https://image.tmdb.org/t/p/w500${tmdbMovie.poster_path}`
                : 'N/A',
            imdbRating: 'N/A',
            Plot: 'No plot available',
            Director: 'N/A',
            Actors: 'N/A',
            Runtime: 'N/A',
            Genre: 'N/A',
            Released: 'N/A'
        };
    }
}

function displayMoviesInGrid(container, movies, showRank = false) {
    if (!container) return;
    
    if (!movies || movies.length === 0) {
        container.innerHTML = '<div style="text-align:center;padding:40px;color:var(--text-muted)">No movies found</div>';
        return;
    }
    
    container.innerHTML = movies.map((movie, idx) => `
        <div class="movie-card" data-id="${movie.imdbID}">
            ${showRank ? `<div class="rank-badge">#${idx + 1}</div>` : ''}
            ${movie.Poster !== 'N/A' 
                ? `<img class="movie-poster" src="${movie.Poster}" alt="${movie.Title}">`
                : `<div class="movie-poster-placeholder"><i class="fas fa-film"></i></div>`
            }
            <div class="movie-info">
                <div class="movie-title">${movie.Title}</div>
                <div class="movie-year">${movie.Year}</div>
                <div class="movie-rating">
                    <i class="fas fa-star"></i>
                    <span>${movie.imdbRating !== 'N/A' ? movie.imdbRating : 'NR'}</span>
                </div>
            </div>
        </div>
    `).join('');
    
    container.querySelectorAll('.movie-card').forEach(card => {
        card.addEventListener('click', () => showMovieDetails(card.dataset.id));
    });
}

async function loadHomeMovies() {
    if (!trendingGrid || !recentGrid) return;
    
    trendingGrid.innerHTML = '<div style="text-align:center;padding:40px;"><div class="loader"></div><p style="margin-top:12px;">Loading trending movies...</p></div>';
    recentGrid.innerHTML = '<div style="text-align:center;padding:40px;"><div class="loader"></div><p style="margin-top:12px;">Loading recent movies...</p></div>';
    
    const trendingMoviesData = await fetchTrendingMovies();
    const recentMoviesData = await fetchRecentMovies();
    
    const trendingMovies = await Promise.all(trendingMoviesData.map(m => getMovieDetails(m)));
    const recentMovies = await Promise.all(recentMoviesData.map(m => getMovieDetails(m)));
    
    displayMoviesInGrid(trendingGrid, trendingMovies, true);
    displayMoviesInGrid(recentGrid, recentMovies, false);
}

// ============================================
// MOVIE DETAILS MODAL
// ============================================

async function showMovieDetails(imdbID) {
    try {
        const url = `https://www.omdbapi.com/?i=${imdbID}&apikey=${OMDB_API_KEY}&plot=full`;
        const response = await fetch(url);
        const movie = await response.json();
        
        if (movie.Response === 'False') throw new Error('Movie not found');
        
        const modalPoster = document.getElementById('modalPoster');
        const modalTitle = document.getElementById('modalTitle');
        const modalDetails = document.getElementById('modalDetails');
        
        if (modalPoster) {
            if (movie.Poster !== 'N/A') {
                modalPoster.src = movie.Poster;
                modalPoster.style.display = 'block';
            } else {
                modalPoster.style.display = 'none';
            }
        }
        
        if (modalTitle) {
            modalTitle.textContent = `${movie.Title} (${movie.Year})`;
        }
        
        if (modalDetails) {
            modalDetails.innerHTML = `
                <div class="modal-detail"><strong>⭐ Rating:</strong> ${movie.imdbRating}/10 (${movie.imdbVotes} votes)</div>
                <div class="modal-detail"><strong>🎬 Runtime:</strong> ${movie.Runtime}</div>
                <div class="modal-detail"><strong>🎭 Genre:</strong> ${movie.Genre}</div>
                <div class="modal-detail"><strong>🎥 Director:</strong> ${movie.Director}</div>
                <div class="modal-detail"><strong>⭐ Cast:</strong> ${movie.Actors}</div>
                <div class="modal-detail"><strong>📝 Plot:</strong> ${movie.Plot}</div>
                <div class="modal-detail"><strong>📅 Released:</strong> ${movie.Released}</div>
            `;
        }
        
        if (modal) {
            modal.classList.remove('hidden');
        }
        
    } catch (error) {
        console.error('Error:', error);
        showError('Could not load movie details');
    }
}

function closeModal() {
    if (modal) {
        modal.classList.add('hidden');
    }
}

// Modal close handlers
const modalClose = document.querySelector('.modal-close');
if (modalClose) {
    modalClose.addEventListener('click', closeModal);
}
if (modal) {
    modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
    });
}

// ============================================
// SEARCH FUNCTIONALITY
// ============================================

async function performSearch(page = 1) {
    const query = movieInput.value.trim();
    if (!query) {
        showError('Please enter a movie name');
        return;
    }
    
    currentSearch = query;
    currentPage = page;
    
    showLoading();
    hideError();
    showSearchResults();
    
    try {
        const url = `https://www.omdbapi.com/?s=${encodeURIComponent(query)}&apikey=${OMDB_API_KEY}&page=${page}`;
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.Response === 'False') {
            throw new Error(data.Error || 'No movies found');
        }
        
        const moviesWithDetails = await Promise.all(
            data.Search.map(async (movie) => {
                const detailUrl = `https://www.omdbapi.com/?i=${movie.imdbID}&apikey=${OMDB_API_KEY}`;
                const detailRes = await fetch(detailUrl);
                const detailData = await detailRes.json();
                return {
                    ...movie,
                    imdbRating: detailData.imdbRating || 'N/A',
                    Plot: detailData.Plot,
                    Director: detailData.Director,
                    Actors: detailData.Actors,
                    Runtime: detailData.Runtime
                };
            })
        );
        
        if (page === 1) {
            currentMovies = moviesWithDetails;
        } else {
            currentMovies = [...currentMovies, ...moviesWithDetails];
        }
        
        totalResults = parseInt(data.totalResults);
        displaySearchResults(filterMovies(currentMovies));
        updateResultsCount();
        
        if (currentMovies.length < totalResults && currentMovies.length < 100) {
            loadMoreContainer.classList.remove('hidden');
        } else {
            loadMoreContainer.classList.add('hidden');
        }
        
        hideLoading();
        
    } catch (error) {
        showError(error.message);
    }
}

function displaySearchResults(movies) {
    if (!moviesGrid) return;
    
    if (movies.length === 0) {
        moviesGrid.innerHTML = '<div style="text-align:center;padding:60px;color:var(--text-muted)">No movies match your filters</div>';
        return;
    }
    
    moviesGrid.innerHTML = movies.map(movie => `
        <div class="movie-card" data-id="${movie.imdbID}">
            ${movie.Poster !== 'N/A' 
                ? `<img class="movie-poster" src="${movie.Poster}" alt="${movie.Title}">`
                : `<div class="movie-poster-placeholder"><i class="fas fa-film"></i></div>`
            }
            <div class="movie-info">
                <div class="movie-title">${movie.Title}</div>
                <div class="movie-year">${movie.Year}</div>
                <div class="movie-rating">
                    <i class="fas fa-star"></i>
                    <span>${movie.imdbRating !== 'N/A' ? movie.imdbRating : 'NR'}</span>
                </div>
            </div>
        </div>
    `).join('');
    
    moviesGrid.querySelectorAll('.movie-card').forEach(card => {
        card.addEventListener('click', () => showMovieDetails(card.dataset.id));
    });
}

function filterMovies(movies) {
    let filtered = [...movies];
    
    const year = yearFilter ? yearFilter.value : 'all';
    if (year !== 'all') {
        filtered = filtered.filter(m => m.Year === year);
    }
    
    const minRating = ratingFilter ? parseInt(ratingFilter.value) : 0;
    if (minRating > 0) {
        filtered = filtered.filter(m => {
            const rating = parseFloat(m.imdbRating);
            return rating >= minRating;
        });
    }
    
    return filtered;
}

function updateResultsCount() {
    if (!resultsStats) return;
    const filtered = filterMovies(currentMovies);
    resultsStats.classList.remove('hidden');
    resultsStats.innerHTML = `Showing ${filtered.length} of ${currentMovies.length} movies`;
}

function applyFilters() {
    if (currentMovies.length > 0) {
        displaySearchResults(filterMovies(currentMovies));
        updateResultsCount();
    }
}

function clearFilters() {
    if (yearFilter) yearFilter.value = 'all';
    if (ratingFilter) ratingFilter.value = '0';
    if (currentMovies.length > 0) {
        displaySearchResults(filterMovies(currentMovies));
        updateResultsCount();
    }
}

function loadMore() {
    currentPage++;
    performSearch(currentPage);
}

// ============================================
// UI HELPERS
// ============================================

function showLoading() {
    if (loadingSpinner) loadingSpinner.classList.remove('hidden');
    if (moviesGrid) moviesGrid.classList.add('hidden');
    hideError();
}

function hideLoading() {
    if (loadingSpinner) loadingSpinner.classList.add('hidden');
    if (moviesGrid) moviesGrid.classList.remove('hidden');
}

function showError(message) {
    if (errorText) errorText.textContent = message;
    if (errorMessage) errorMessage.classList.remove('hidden');
    if (moviesGrid) moviesGrid.classList.add('hidden');
    if (loadMoreContainer) loadMoreContainer.classList.add('hidden');
    hideLoading();
}

function hideError() {
    if (errorMessage) errorMessage.classList.add('hidden');
}

// ============================================
// FIXED NAVIGATION FUNCTIONS
// ============================================

function showHome() {
    // Hide search results
    if (searchResults) searchResults.classList.add('hidden');
    if (filtersSection) filtersSection.classList.add('hidden');
    
    // Show home sections
    if (homeSections) homeSections.classList.remove('hidden');
    
    // Clear input and results
    if (movieInput) movieInput.value = '';
    currentMovies = [];
    
    // Clear any error messages
    hideError();
    
    // Reload home movies to ensure fresh data
    loadHomeMovies();
}

function showSearchResults() {
    // Hide home sections
    if (homeSections) homeSections.classList.add('hidden');
    
    // Show search results
    if (searchResults) searchResults.classList.remove('hidden');
    if (filtersSection) filtersSection.classList.remove('hidden');
}

// ============================================
// FIXED SEARCH FUNCTION
// ============================================

function handleSearch() {
    const query = movieInput ? movieInput.value.trim() : '';
    if (query) {
        performSearch(1);
    } else {
        showError('Please enter a movie name');
    }
}

function handleSearch() {
    if (movieInput && movieInput.value.trim()) {
        performSearch(1);
    } else {
        showError('Please enter a movie name');
    }
}

// ============================================
// REFRESH FUNCTIONS
// ============================================

function refreshTrending() {
    loadHomeMovies();
}

function refreshRecent() {
    loadHomeMovies();
}

// ============================================
// EVENT LISTENERS (Make sure these exist)
// ============================================

// Search button
if (searchBtn) {
    searchBtn.addEventListener('click', handleSearch);
}

// Enter key on input
if (movieInput) {
    movieInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            handleSearch();
        }
    });
}

// Back to Home button - FIXED
if (backToHomeBtn) {
    // Remove any existing listeners to avoid duplicates
    const newBackBtn = backToHomeBtn.cloneNode(true);
    backToHomeBtn.parentNode.replaceChild(newBackBtn, backToHomeBtn);
    
    newBackBtn.addEventListener('click', (e) => {
        e.preventDefault();
        showHome();
    });
}

// Filters
if (yearFilter) yearFilter.addEventListener('change', applyFilters);
if (ratingFilter) ratingFilter.addEventListener('change', applyFilters);
if (clearFiltersBtn) clearFiltersBtn.addEventListener('click', clearFilters);
if (loadMoreBtn) loadMoreBtn.addEventListener('click', loadMore);

// Refresh buttons
const refreshTrendingBtn = document.getElementById('refreshTrendingBtn');
const refreshRecentBtn = document.getElementById('refreshRecentBtn');
if (refreshTrendingBtn) {
    refreshTrendingBtn.addEventListener('click', () => loadHomeMovies());
}
if (refreshRecentBtn) {
    refreshRecentBtn.addEventListener('click', () => loadHomeMovies());
}

// ============================================
// INITIALIZATION
// ============================================

async function init() {
    initTheme();
    await loadHomeMovies();
    showHome(); // Start on home page
    console.log('Movie Explorer initialized');
}

// Start the app
init();

// Start the app
init();