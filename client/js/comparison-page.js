// Travencia_Project/client/js/comparison-page.js

const COMPARISON_API_URL = 'http://localhost:3000/api/all'; // New aggregate endpoint

let globalComparisonData = [];

/**
 * Fetches all comparison data from the backend.
 */
async function fetchAllComparisonData() {
    try {
        const response = await fetch(COMPARISON_API_URL);
        if (!response.ok) {
            throw new Error('Failed to fetch comparison data.');
        }
        globalComparisonData = await response.json();
        
        populateFilters(globalComparisonData);
        updateComparisonTable(globalComparisonData);

    } catch (error) {
        console.error('Error loading global comparison data:', error);
        document.getElementById('comparison-data-table-body').innerHTML = 
            `<tr><td colspan="5" style="color: red;">Error: ${error.message}</td></tr>`;
    }
}

/**
 * Populates the Place and Category dropdowns.
 */
function populateFilters(data) {
    const placeSelect = document.getElementById('select-place'); // Assuming this is the ID of your Place filter
    const categorySelect = document.getElementById('select-category'); // Assuming this is the ID of your Category filter

    const uniquePlaces = new Set();
    const uniqueCategories = new Set(['Entry Tickets', 'Transport', 'Food', 'Souvenirs']); // Static list from your HTML

    // Collect unique place names from the fetched data
    data.forEach(item => {
        if (item.place_id && item.place_id.placeName) {
            uniquePlaces.add(item.place_id.placeName);
        }
    });

    // Populate Place filter
    placeSelect.innerHTML = '<option value="All Places">All Places</option>';
    uniquePlaces.forEach(placeName => {
        placeSelect.innerHTML += `<option value="${placeName}">${placeName}</option>`;
    });

    // NOTE: Category filter is often static, but if it needs dynamic population, this is where you'd do it.
}

/**
 * Renders the data into the main Comparison Table.
 */
function updateComparisonTable(data) {
    const tableBody = document.getElementById('comparison-data-table-body');
    if (!tableBody) return;
    
    if (data.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="5">No data matching your filters.</td></tr>`;
        return;
    }

    tableBody.innerHTML = '';
    data.forEach(item => {
        // Ensure placeName exists before proceeding
        const placeName = item.place_id ? item.place_id.placeName : 'Unknown Place';
        
        tableBody.innerHTML += `
            <tr>
                <td>${placeName}</td>
                <td>${item.category || 'Souvenirs'}</td> 
                <td>${item.avg_price || 'N/A'}</td>
                <td>${item.quoted_price}</td>
                <td>${item.difference_percent}%</td>
            </tr>
        `;
    });
}

// Attach event listeners for filtering (optional but recommended)
// function handleFilterChange() { /* ... filtering logic ... */ }
// placeSelect.addEventListener('change', handleFilterChange);
// categorySelect.addEventListener('change', handleFilterChange);


document.addEventListener('DOMContentLoaded', fetchAllComparisonData);