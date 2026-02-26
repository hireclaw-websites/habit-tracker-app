// HabitTracker - Main JavaScript

// State management
let habits = JSON.parse(localStorage.getItem('habits')) || [];
let editingHabitId = null;

// DOM Elements
const habitsContainer = document.getElementById('habitsContainer');
const emptyState = document.getElementById('emptyState');
const addHabitBtn = document.getElementById('addHabitBtn');
const habitModal = document.getElementById('habitModal');
const closeModal = document.getElementById('closeModal');
const cancelBtn = document.getElementById('cancelBtn');
const habitForm = document.getElementById('habitForm');
const modalTitle = document.getElementById('modalTitle');
const habitNameInput = document.getElementById('habitName');
const selectedEmojiInput = document.getElementById('selectedEmoji');
const emojiOptions = document.querySelectorAll('.emoji-option');
const confettiCanvas = document.getElementById('confettiCanvas');

// Stats elements
const totalHabitsEl = document.getElementById('totalHabits');
const weekProgressEl = document.getElementById('weekProgress');
const bestStreakEl = document.getElementById('bestStreak');

// Initialize
function init() {
    renderHabits();
    updateStats();
    setupEventListeners();
    checkWeeklyReset();
}

// Event Listeners
function setupEventListeners() {
    addHabitBtn.addEventListener('click', () => openModal());
    closeModal.addEventListener('click', closeModalFn);
    cancelBtn.addEventListener('click', closeModalFn);
    
    habitModal.addEventListener('click', (e) => {
        if (e.target === habitModal) closeModalFn();
    });
    
    habitForm.addEventListener('submit', handleSubmit);
    
    // Emoji selection
    emojiOptions.forEach(emoji => {
        emoji.addEventListener('click', () => selectEmoji(emoji));
    });
}

// Get current week dates (Mon-Sun)
function getCurrentWeek() {
    const today = new Date();
    const dayOfWeek = today.getDay(); // 0 = Sunday, 1 = Monday
    const diff = today.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
    const monday = new Date(today.setDate(diff));
    
    const week = [];
    for (let i = 0; i < 7; i++) {
        const date = new Date(monday);
        date.setDate(monday.getDate() + i);
        week.push({
            date: date.toISOString().split('T')[0],
            dayName: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i],
            dayNumber: date.getDate()
        });
    }
    return week;
}

// Get week key for storage
function getWeekKey() {
    const week = getCurrentWeek();
    return week[0].date; // Monday's date as week identifier
}

// Create new habit
function createHabit(name, emoji) {
    return {
        id: Date.now().toString(),
        name,
        emoji,
        createdAt: new Date().toISOString(),
        archived: false,
        completions: {} // keyed by weekKey
    };
}

// Save habits to localStorage
function saveHabits() {
    localStorage.setItem('habits', JSON.stringify(habits));
}

// Open modal (add or edit)
function openModal(habitId = null) {
    editingHabitId = habitId;
    
    if (habitId) {
        const habit = habits.find(h => h.id === habitId);
        modalTitle.textContent = 'Edit Habit';
        habitNameInput.value = habit.name;
        selectEmojiByValue(habit.emoji);
    } else {
        modalTitle.textContent = 'Add New Habit';
        habitNameInput.value = '';
        selectEmojiByValue('💧');
    }
    
    habitModal.classList.add('active');
    habitNameInput.focus();
}

// Close modal
function closeModalFn() {
    habitModal.classList.remove('active');
    editingHabitId = null;
}

// Select emoji
function selectEmoji(emojiEl) {
    emojiOptions.forEach(e => e.classList.remove('selected'));
    emojiEl.classList.add('selected');
    selectedEmojiInput.value = emojiEl.dataset.emoji;
}

// Select emoji by value
function selectEmojiByValue(value) {
    emojiOptions.forEach(e => {
        e.classList.toggle('selected', e.dataset.emoji === value);
    });
    selectedEmojiInput.value = value;
}

// Handle form submit
function handleSubmit(e) {
    e.preventDefault();
    
    const name = habitNameInput.value.trim();
    const emoji = selectedEmojiInput.value;
    
    if (!name) return;
    
    if (editingHabitId) {
        const habit = habits.find(h => h.id === editingHabitId);
        habit.name = name;
        habit.emoji = emoji;
    } else {
        habits.push(createHabit(name, emoji));
    }
    
    saveHabits();
    renderHabits();
    updateStats();
    closeModalFn();
}

// Toggle habit completion for a day
function toggleCompletion(habitId, date) {
    const habit = habits.find(h => h.id === habitId);
    const weekKey = getWeekKey();
    
    if (!habit.completions[weekKey]) {
        habit.completions[weekKey] = [];
    }
    
    const completions = habit.completions[weekKey];
    const index = completions.indexOf(date);
    
    if (index > -1) {
        completions.splice(index, 1);
    } else {
        completions.push(date);
    }
    
    saveHabits();
    renderHabits();
    updateStats();
    
    // Check for 100% completion
    checkPerfectWeek();
}

// Calculate streak for a habit
function calculateStreak(habit) {
    let streak = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    // Check backwards from today
    for (let i = 0; i < 365; i++) {
        const checkDate = new Date(today);
        checkDate.setDate(today.getDate() - i);
        const dateStr = checkDate.toISOString().split('T')[0];
        
        // Find which week this date belongs to
        const dayOfWeek = checkDate.getDay();
        const diff = checkDate.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
        const monday = new Date(checkDate);
        monday.setDate(diff);
        const weekKey = monday.toISOString().split('T')[0];
        
        const completions = habit.completions[weekKey] || [];
        
        if (completions.includes(dateStr)) {
            streak++;
        } else if (i === 0) {
            // Today not completed yet, continue checking
            continue;
        } else {
            break;
        }
    }
    
    return streak;
}

// Get best streak ever
function getBestStreak() {
    let best = 0;
    habits.forEach(habit => {
        const streak = calculateStreak(habit);
        if (streak > best) best = streak;
    });
    return best;
}

// Calculate week progress
function getWeekProgress() {
    if (habits.length === 0) return 0;
    
    const week = getCurrentWeek();
    const weekKey = getWeekKey();
    let totalCells = habits.filter(h => !h.archived).length * 7;
    let completedCells = 0;
    
    habits.forEach(habit => {
        if (habit.archived) return;
        const completions = habit.completions[weekKey] || [];
        completedCells += completions.length;
    });
    
    return totalCells > 0 ? Math.round((completedCells / totalCells) * 100) : 0;
}

// Check for perfect week (100% completion)
function checkPerfectWeek() {
    const progress = getWeekProgress();
    if (progress === 100) {
        triggerConfetti();
    }
}

// Confetti effect
function triggerConfetti() {
    const ctx = confettiCanvas.getContext('2d');
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
    
    const particles = [];
    const colors = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];
    
    for (let i = 0; i < 150; i++) {
        particles.push({
            x: Math.random() * confettiCanvas.width,
            y: Math.random() * confettiCanvas.height - confettiCanvas.height,
            vx: (Math.random() - 0.5) * 4,
            vy: Math.random() * 3 + 2,
            color: colors[Math.floor(Math.random() * colors.length)],
            size: Math.random() * 8 + 4,
            rotation: Math.random() * 360,
            rotationSpeed: (Math.random() - 0.5) * 10
        });
    }
    
    let animationId;
    let frameCount = 0;
    
    function animate() {
        ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
        
        particles.forEach(p => {
            p.x += p.vx;
            p.y += p.vy;
            p.rotation += p.rotationSpeed;
            
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate((p.rotation * Math.PI) / 180);
            ctx.fillStyle = p.color;
            ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
            ctx.restore();
        });
        
        frameCount++;
        if (frameCount < 180) {
            animationId = requestAnimationFrame(animate);
        } else {
            ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
        }
    }
    
    animate();
}

// Archive habit
function archiveHabit(habitId) {
    const habit = habits.find(h => h.id === habitId);
    habit.archived = !habit.archived;
    saveHabits();
    renderHabits();
    updateStats();
}

// Delete habit
function deleteHabit(habitId) {
    if (confirm('Are you sure you want to delete this habit?')) {
        habits = habits.filter(h => h.id !== habitId);
        saveHabits();
        renderHabits();
        updateStats();
    }
}

// Render habits
function renderHabits() {
    const activeHabits = habits.filter(h => !h.archived);
    const archivedHabits = habits.filter(h => h.archived);
    const week = getCurrentWeek();
    const weekKey = getWeekKey();
    
    // Show/hide empty state
    emptyState.classList.toggle('hidden', activeHabits.length > 0);
    
    let html = '';
    
    // Render active habits
    activeHabits.forEach(habit => {
        html += renderHabitCard(habit, week, weekKey);
    });
    
    // Render archived section if any
    if (archivedHabits.length > 0) {
        html += `
            <div class="archived-section">
                <h3 class="archived-title">📦 Archived (${archivedHabits.length})</h3>
            </div>
        `;
        archivedHabits.forEach(habit => {
            html += renderHabitCard(habit, week, weekKey, true);
        });
    }
    
    habitsContainer.innerHTML = html;
    
    // Attach event listeners to day cells
    document.querySelectorAll('.day-cell').forEach(cell => {
        cell.addEventListener('click', () => {
            const habitId = cell.dataset.habitId;
            const date = cell.dataset.date;
            toggleCompletion(habitId, date);
        });
    });
    
    // Attach edit/delete/archive listeners
    document.querySelectorAll('.edit-btn').forEach(btn => {
        btn.addEventListener('click', () => openModal(btn.dataset.habitId));
    });
    
    document.querySelectorAll('.archive-btn').forEach(btn => {
        btn.addEventListener('click', () => archiveHabit(btn.dataset.habitId));
    });
    
    document.querySelectorAll('.delete-btn').forEach(btn => {
        btn.addEventListener('click', () => deleteHabit(btn.dataset.habitId));
    });
}

// Render single habit card
function renderHabitCard(habit, week, weekKey, isArchived = false) {
    const completions = habit.completions[weekKey] || [];
    const streak = calculateStreak(habit);
    
    let gridHtml = '';
    week.forEach(day => {
        const isCompleted = completions.includes(day.date);
        const isToday = day.date === new Date().toISOString().split('T')[0];
        
        gridHtml += `
            <div class="day-cell ${isCompleted ? 'completed' : ''} ${isToday ? 'today' : ''}" 
                 data-habit-id="${habit.id}" 
                 data-date="${day.date}"
                 style="position: relative;">
                <span class="day-name">${day.dayName}</span>
                <span class="day-number">${day.dayNumber}</span>
            </div>
        `;
    });
    
    const archiveIcon = isArchived ? '↩️' : '📦';
    const archiveTitle = isArchived ? 'Restore' : 'Archive';
    
    return `
        <div class="habit-card ${isArchived ? 'archived' : ''}">
            <div class="habit-header">
                <div class="habit-info">
                    <div class="habit-emoji">${habit.emoji}</div>
                    <div>
                        <div class="habit-title">${escapeHtml(habit.name)}</div>
                        <div class="habit-streak">
                            <span>🔥</span>
                            <span class="streak-count ${streak > 0 ? 'streak-animation' : ''}">${streak} day${streak !== 1 ? 's' : ''}</span>
                        </div>
                    </div>
                </div>
                <div class="habit-actions">
                    <button class="icon-btn edit-btn" data-habit-id="${habit.id}" title="Edit">✏️</button>
                    <button class="icon-btn archive-btn" data-habit-id="${habit.id}" title="${archiveTitle}">${archiveIcon}</button>
                    <button class="icon-btn delete" data-habit-id="${habit.id}" title="Delete">🗑️</button>
                </div>
            </div>
            <div class="weekly-grid">
                ${gridHtml}
            </div>
        </div>
    `;
}

// Escape HTML
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Update stats
function updateStats() {
    const activeHabits = habits.filter(h => !h.archived);
    totalHabitsEl.textContent = activeHabits.length;
    weekProgressEl.textContent = getWeekProgress() + '%';
    bestStreakEl.textContent = getBestStreak();
}

// Check for weekly reset (new week)
function checkWeeklyReset() {
    const lastVisit = localStorage.getItem('lastVisit');
    const today = new Date().toISOString().split('T')[0];
    
    if (lastVisit) {
        const lastWeek = getWeekKeyForDate(new Date(lastVisit));
        const currentWeek = getWeekKey();
        
        if (lastWeek !== currentWeek) {
            // New week started - could show a notification here
            console.log('New week! Starting fresh.');
        }
    }
    
    localStorage.setItem('lastVisit', today);
}

// Get week key for any date
function getWeekKeyForDate(date) {
    const dayOfWeek = date.getDay();
    const diff = date.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
    const monday = new Date(date);
    monday.setDate(diff);
    return monday.toISOString().split('T')[0];
}

// Initialize app
init();
