document.addEventListener('DOMContentLoaded', () => {
    const candidatesContainer = document.getElementById('candidates-container');
    const votingSection = document.getElementById('voting-section');
    const voteForm = document.getElementById('vote-form');
    const selectedCandidateName = document.getElementById('selected-candidate-name');
    const selectedCandidateId = document.getElementById('selected-candidate-id');
    const cancelVoteBtn = document.getElementById('cancel-vote');
    const resultsContainer = document.getElementById('results-container');
    const alertBox = document.getElementById('alert-box');

    // Fetch and display candidates
    async function loadCandidates() {
        try {
            const res = await fetch('/api/candidates');
            const candidates = await res.json();
            
            candidatesContainer.innerHTML = '';
            candidates.forEach(candidate => {
                const card = document.createElement('div');
                card.className = 'card candidate-card';
                card.innerHTML = `
                    <img src="${candidate.photo}" alt="${candidate.name}">
                    <h3>${candidate.name}</h3>
                    <p>"${candidate.program}"</p>
                    <button class="btn btn-primary vote-trigger-btn" data-id="${candidate.id}" data-name="${candidate.name}">Vote</button>
                `;
                candidatesContainer.appendChild(card);
            });

            // Add Event Listeners to individual "Vote" buttons
            document.querySelectorAll('.vote-trigger-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    selectedCandidateName.textContent = e.target.dataset.name;
                    selectedCandidateId.value = e.target.dataset.id;
                    votingSection.classList.remove('hidden');
                    votingSection.scrollIntoView({ behavior: 'smooth' });
                });
            });

        } catch (err) {
            showAlert('Error loading candidates.', 'danger');
        }
    }

    // Fetch and display live results
    async function loadResults() {
        try {
            const res = await fetch('/api/results');
            const results = await res.json();
            
            const totalVotes = results.reduce((acc, curr) => acc + curr.vote_count, 0);

            resultsContainer.innerHTML = '';
            results.forEach(row => {
                const percentage = totalVotes > 0 ? Math.round((row.vote_count / totalVotes) * 100) : 0;
                
                const resultRow = document.createElement('div');
                resultRow.className = 'result-row';
                resultRow.innerHTML = `
                    <div><strong>${row.name}</strong> — ${row.vote_count} vote(s)</div>
                    <div class="progress-bar-bg">
                        <div class="progress-bar-fill" style="width: ${percentage}%">${percentage}%</div>
                    </div>
                `;
                resultsContainer.appendChild(resultRow);
            });
        } catch (err) {
            console.error('Error loading results:', err);
        }
    }

    // Handle Form Submission (Voting Action)
    voteForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const studentId = document.getElementById('student-id').value.trim();
        const candidateId = selectedCandidateId.value;

        try {
            const res = await fetch('/api/vote', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ studentId, candidateId })
            });

            const data = await res.json();

            if (res.ok) {
                showAlert(data.message, 'success');
                voteForm.reset();
                votingSection.classList.add('hidden');
                loadResults(); // Refresh election tallies live
            } else {
                showAlert(data.error, 'danger');
            }
        } catch (err) {
            showAlert('Connection error. Please try again.', 'danger');
        }
    });

    // Cancel Voting Selection
    cancelVoteBtn.addEventListener('click', () => {
        voteForm.reset();
        votingSection.classList.add('hidden');
    });

    // Helper function to display notices
    function showAlert(message, type) {
        alertBox.textContent = message;
        alertBox.className = `alert alert-${type}`;
        alertBox.scrollIntoView({ behavior: 'smooth' });
        
        // Auto-hide alert after 4 seconds
        setTimeout(() => {
            alertBox.classList.add('hidden');
        }, 4000);
    }

    // Initial Launch Execution
    loadCandidates();
    loadResults();
});