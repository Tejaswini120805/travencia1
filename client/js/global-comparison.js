// Travencia_Project/client/js/global-comparison.js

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
        applyFiltersAndDisplay(globalComparisonData);

    } catch (error) {
        console.error('Error loading global comparison data:', error);
        document.getElementById('comparison-data-table-body').innerHTML = 
            `<tr><td colspan="5" style="color: red; text-align: center;">Error: ${error.message}. Check if Node server is running and MongoDB has data.</td></tr>`;
    }
}

/**
 * Populates the Place filter dropdown.
 */
function populateFilters(data) {
    const placeSelect = document.getElementById('select-place'); 
    
    // Safety check to ensure the element exists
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
    placeSelect.innerHTML = '<option value="All Places">All Places</option>';
    uniquePlaces.forEach(placeName => {
        placeSelect.innerHTML += `<option value="${placeName}">${placeName}</option>`;
    });

    // Add event listeners for filtering
    placeSelect.addEventListener('change', handleFilterChange);
    document.getElementById('select-category').addEventListener('change', handleFilterChange);
}


/**
 * Filters the data and updates the table.
 */
function applyFiltersAndDisplay(data) {
    const tableBody = document.getElementById('comparison-data-table-body');
    if (!tableBody) return;
    
    // Get current filter values (assuming filter elements exist)
    const selectedPlace = document.getElementById('select-place').value;
    // const selectedCategory = document.getElementById('select-category').value; 
    
    // --- Filtering Logic (Basic Example) ---
    const filteredData = data.filter(item => {
        const itemPlaceName = item.place_id ? item.place_id.placeName : 'Unknown Place';
        
        const placeMatch = (selectedPlace === 'All Places' || itemPlaceName === selectedPlace);
        // Add category filtering here if you expand your model with a category field
        
        return placeMatch;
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
    applyFiltersAndDisplay(globalComparisonData);
}


document.addEventListener('DOMContentLoaded', loadGlobalComparisonData);