const todoInput = document.getElementById('todo-input');
const addBtn = document.getElementById('add-btn');
const todoList = document.getElementById('todo-list');
const itemsLeft = document.getElementById('items-left');
const dateDisplay = document.getElementById('date-display');

// Set Date
const options = { weekday: 'long', month: 'short', day: 'numeric' };
dateDisplay.textContent = new Date().toLocaleDateString('en-US', options);

// Fetch Todos
async function fetchTodos() {
    try {
        const res = await fetch('/api/todos');
        const todos = await res.json();
        renderTodos(todos);
    } catch (err) {
        console.error('Error fetching todos:', err);
    }
}

// Render Todos
function renderTodos(todos) {
    todoList.innerHTML = '';
    todos.forEach((todo, index) => {
        const li = document.createElement('li');
        li.className = `todo-item ${todo.completed ? 'completed' : ''}`;
        li.dataset.id = todo.id;
        li.style.animationDelay = `${index * 0.1}s`;

        li.innerHTML = `
            <input type="checkbox" class="checkbox" ${todo.completed ? 'checked' : ''}>
            <span class="todo-text" contenteditable="true">${todo.text}</span>
            <button class="delete-btn"><i class="fas fa-trash"></i></button>
        `;

        // Event Listeners for inside the item
        const checkbox = li.querySelector('.checkbox');
        checkbox.addEventListener('change', () => toggleTodo(todo.id, checkbox.checked));

        const deleteBtn = li.querySelector('.delete-btn');
        deleteBtn.addEventListener('click', () => deleteTodo(todo.id));

        const todoText = li.querySelector('.todo-text');
        // Save on blur or enter
        todoText.addEventListener('blur', () => {
            const newText = todoText.innerText.trim();
            if (newText && newText !== todo.text) {
                updateTodoText(todo.id, newText);
            } else if (!newText) {
                // If empty, reset to original text
                todoText.innerText = todo.text;
            }
        });

        todoText.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                todoText.blur();
            }
        });

        todoList.appendChild(li);
    });
    updateCount(todos);
}

// Update Active Count
function updateCount(todos) {
    const activeCount = todos.filter(t => !t.completed).length;
    itemsLeft.textContent = `${activeCount} item${activeCount !== 1 ? 's' : ''} left`;
}

// Add Todo
async function addTodo() {
    const text = todoInput.value.trim();
    if (!text) return;

    try {
        const res = await fetch('/api/todos', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text })
        });
        if (res.ok) {
            todoInput.value = '';
            fetchTodos();
        }
    } catch (err) {
        console.error('Error adding todo:', err);
    }
}

// Toggle Todo
async function toggleTodo(id, completed) {
    try {
        await fetch(`/api/todos/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ completed })
        });
        // We could just toggle class client side, but re-fetching ensures sync.
        // For smoother UX, let's just toggle class if we trust the server OR fetch all.
        // Let's refetch to be safe and simple.
        fetchTodos();
    } catch (err) {
        console.error('Error toggling todo:', err);
    }
}

// Update Todo Text
async function updateTodoText(id, text) {
    try {
        await fetch(`/api/todos/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text })
        });
        // No need to fetchTodos here usually, since we just edited it in place.
        // But for consistency let's leave it or fetch.
        // Using fetchTodos ensures we get the "trimmed" or sanitised version from server if any.
        // But it interrupts the user flow if we wipe Dom. 
        // We won't re-render for text edit to keep focus if needed, but here we blurred already.
    } catch (err) {
        console.error('Error updating todo text:', err);
    }
}

// Delete Todo
async function deleteTodo(id) {
    // Add exit animation
    const li = document.querySelector(`li[data-id="${id}"]`);
    if (li) {
        li.style.transform = 'translateX(100px)';
        li.style.opacity = '0';
    }

    // Wait for animation
    setTimeout(async () => {
        try {
            await fetch(`/api/todos/${id}`, {
                method: 'DELETE'
            });
            fetchTodos();
        } catch (err) {
            console.error('Error deleting todo:', err);
        }
    }, 300);
}

// Global Listeners
addBtn.addEventListener('click', addTodo);
todoInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addTodo();
});

// Initial Load
fetchTodos();
