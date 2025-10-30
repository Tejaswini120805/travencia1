// Travencia_Project/client/js/comparison.js

const COMPARISON_API_URL = 'http://localhost:3000/api/all'; 

let globalComparisonData = [];

/**
 * Fetches all comparison data and initializes the page.
 */
async function loadGlobalComparisonData() {
    try {
        const response = await fetch(COMPARISON_API_URL);
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Failed to fetch comparison data from server.');
        }

        globalComparisonData = data;
        
        // This is where you populate the HTML elements
        populateFilters(globalComparisonData);
        // Initially display all data without filtering
        applyFiltersAndDisplay(globalComparisonData); 

    } catch (error) {
        console.error('Error loading global comparison data:', error);
        document.getElementById('comparison-table-body').innerHTML = 
            `<tr><td colspan="5" style="color: red; text-align: center;">Error: ${error.message}. Check if Node server is running and MongoDB has data.</td></tr>`;
    }
}

/**
 * Populates the Place filter dropdown.
 */
function populateFilters(data) {
    // --- CORRECTED ID ---
    const placeSelect = document.getElementById('place-filter'); 
    
    if (!placeSelect) return; 

    // Extract unique place names
    const uniquePlaces = new Set();
    data.forEach(item => {
        // Use the populated placeName from the backend response
        if (item.place_id && item.place_id.placeName) {
            uniquePlaces.add(item.place_id.placeName);
        }
    });

    // Populate Place filter
    // NOTE: The first option "All Places" is already in the HTML.
    uniquePlaces.forEach(placeName => {
        placeSelect.innerHTML += `<option value="${placeName}">${placeName}</option>`;
    });

    // Add event listeners for filtering
    placeSelect.addEventListener('change', handleFilterChange);
    document.getElementById('category-filter').addEventListener('change', handleFilterChange); // CORRECTED ID
}

/**
 * Filters the data and updates the table.
 */
function applyFiltersAndDisplay(data) {
    // --- CORRECTED ID ---
    const tableBody = document.getElementById('comparison-table-body');
    if (!tableBody) return;
    
    // Get current filter values
    const selectedPlace = document.getElementById('place-filter').value;
    const selectedCategory = document.getElementById('category-filter').value; 
    
    // --- Filtering Logic ---
    const filteredData = data.filter(item => {
        const itemPlaceName = item.place_id ? item.place_id.placeName : '';
        // NOTE: item_name categorization is simplified here as your model lacks a category field in UserComparison.
        const itemCategory = 'Souvenir'; // Placeholder/Default category for items like "Mysore Pak"
        
        const placeMatch = (selectedPlace === 'All Places' || itemPlaceName === selectedPlace);
        const categoryMatch = (selectedCategory === 'All Categories' || !selectedCategory || itemCategory === selectedCategory);
        
        // You would need a more robust way to categorize items like "Mysore Pak" into "Souvenir" or "Food"
        // For now, we only apply the Place filter reliably.
        
        return placeMatch; // Only filtering by place for stability
    });
    // ---------------------------------------

    if (filteredData.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="5" style="text-align: center;">No data matching your filters.</td></tr>`;
        return;
    }

    // Render the Table
    tableBody.innerHTML = '';
    filteredData.forEach(item => {
        tableBody.innerHTML += `
            <tr>
                <td>${item.place_id ? item.place_id.placeName : 'Unknown'}</td>
                <td>${item.item_name}</td> 
                <td>₹${item.localAveragePrice || 'N/A'}</td> 
                <td>₹${item.quoted_price}</td>
                <td style="color: ${item.status_flag === 'Overpriced!' ? 'red' : item.status_flag === 'Bargain Possible' ? 'orange' : 'green'};">${item.difference_percent}%</td>
            </tr>
        `;
    });
}

/**
 * Event handler for filter changes.
 */
function handleFilterChange() {
    // Reset table body with data and then filter
    applyFiltersAndDisplay(globalComparisonData);
}

// ------------------------------------------------------------------
// INIT
// ------------------------------------------------------------------

document.addEventListener('DOMContentLoaded', loadGlobalComparisonData);