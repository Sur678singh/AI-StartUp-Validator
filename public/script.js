// API Configuration
const API_BASE_URL = 'https://ai-startup-validator-wvw9.onrender.com';

// Store current report data
let currentReportData = null;

/**
 * Handle form submission
 */
async function handleSubmit(event) {
    event.preventDefault();
    
    const ideaInput = document.getElementById('ideaInput');
    const idea = ideaInput.value.trim();
    
    if (!idea) {
        showError('Please enter your startup idea');
        return;
    }

    // Show results section and loading state
    const resultsSection = document.getElementById('resultsSection');
    const loadingState = document.getElementById('loadingState');
    const resultsContent = document.getElementById('resultsContent');
    
    resultsSection.style.display = 'block';
    loadingState.style.display = 'block';
    resultsContent.style.display = 'none';

    // Disable submit button
    const submitBtn = document.querySelector('#ideaForm button[type="submit"]');
    submitBtn.disabled = true;
    document.getElementById('btnLoader').style.display = 'inline-flex';
    document.querySelector('.btn-text').style.display = 'none';

    try {
        // Call backend API
        const response = await fetch(`${API_BASE_URL}/validation`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ idea: idea })
        });

        if (!response.ok) {
            throw new Error(`API Error: ${response.status}`);
        }

        const data = await response.json();
        currentReportData = data;

        // Display results
        displayResults(data);

        // Scroll to results
        resultsSection.scrollIntoView({ behavior: 'smooth' });

    } catch (error) {
        console.error('Error:', error);
        showError(`Failed to analyze idea: ${error.message}. Make sure your backend is running at ${API_BASE_URL}`);
        resultsSection.style.display = 'none';
    } finally {
        // Re-enable submit button
        submitBtn.disabled = false;
        document.getElementById('btnLoader').style.display = 'none';
        document.querySelector('.btn-text').style.display = 'inline-flex';
    }
}

/**
 * Display analysis results
 */
function displayResults(data) {

    // Beautiful formatter
    const formatContent = (content) => {

        if (!content) {
            return `
                <div class="empty-result">
                    No data available
                </div>
            `;
        }

        let formatted = content

            // Headers
            .replace(/^### (.*$)/gim, '<h3>$1</h3>')
            .replace(/^## (.*$)/gim, '<h2>$1</h2>')
            .replace(/^# (.*$)/gim, '<h1>$1</h1>')

            // Bold
            .replace(/\*\*(.*?)\*\*/gim, '<strong>$1</strong>')

            // Bullet Points
            .replace(/^- (.*$)/gim, '<li>$1</li>')
            .replace(/^• (.*$)/gim, '<li>$1</li>')

            // Line breaks
            .replace(/\n/g, '<br>');

        // Wrap bullet points
        formatted = formatted.replace(
            /(<li>.*?<\/li>)/gs,
            '<ul>$1</ul>'
        );

        return formatted;
    };

    // Fill Cards
    document.getElementById('problemResult').innerHTML =
        formatContent(data.problem_statements);

    document.getElementById('marketResult').innerHTML =
        formatContent(data.market_demands);

    document.getElementById('competitorResult').innerHTML =
        formatContent(data.competitors);

    document.getElementById('feasibilityResult').innerHTML =
        formatContent(data.ai_feasibility);

    document.getElementById('swotResult').innerHTML =
        formatContent(data.swot_analysis);

    document.getElementById('reportResult').innerHTML =
        formatContent(data.report);

    // Hide loading
    document.getElementById('loadingState').style.display = 'none';

    // Show results
    document.getElementById('resultsContent').style.display = 'block';

    // Card animations
    const cards = document.querySelectorAll('.result-card');

    cards.forEach((card, index) => {

        card.style.opacity = '0';
        card.style.transform = 'translateY(20px)';

        setTimeout(() => {

            card.style.transition = 'all 0.5s ease';

            card.style.opacity = '1';
            card.style.transform = 'translateY(0)';

        }, index * 150);

    });

    // Smooth animation for full results
    document.getElementById('resultsContent').animate([
        {
            opacity: 0,
            transform: 'translateY(20px)'
        },
        {
            opacity: 1,
            transform: 'translateY(0)'
        }
    ], {
        duration: 700,
        easing: 'ease'
    });
}

/**
 * Reset form and results
 */
function resetForm() {
    document.getElementById('ideaForm').reset();
    document.getElementById('resultsSection').style.display = 'none';
    document.getElementById('ideaInput').focus();
    currentReportData = null;
}

/**
 * Download report as text file
 */
function downloadReport() {
    if (!currentReportData) return;

    const reportContent = `
STARTUP VALIDATION REPORT
Generated: ${new Date().toLocaleString()}
${'='.repeat(50)}

PROBLEM STATEMENT
${'-'.repeat(50)}
${currentReportData.problem_statements}

MARKET DEMAND
${'-'.repeat(50)}
${currentReportData.market_demands}

COMPETITOR ANALYSIS
${'-'.repeat(50)}
${currentReportData.competitors}

AI FEASIBILITY
${'-'.repeat(50)}
${currentReportData.ai_feasibility}

SWOT ANALYSIS
${'-'.repeat(50)}
${currentReportData.swot_analysis}

FINAL VALIDATION REPORT
${'-'.repeat(50)}
${currentReportData.report}
    `.trim();

    // Create blob and download
    const blob = new Blob([reportContent], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `startup-validation-report-${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
}

/**
 * Show error modal
 */
function showError(message) {
    document.getElementById('errorMessage').textContent = message;
    document.getElementById('errorModal').classList.add('show');
}

/**
 * Close error modal
 */
function closeError() {
    document.getElementById('errorModal').classList.remove('show');
}

/**
 * Close error modal when clicking outside
 */
window.addEventListener('click', (event) => {
    const modal = document.getElementById('errorModal');
    if (event.target === modal) {
        modal.classList.remove('show');
    }
});

/**
 * Initialize on page load
 */
document.addEventListener('DOMContentLoaded', () => {
    // Focus on input
    document.getElementById('ideaInput').focus();

    // Log API URL for debugging
    console.log(`[v0] API Base URL: ${API_BASE_URL}`);
});