const TASK_KEY = 'family-tasks';
const ALBUM_KEY = 'family-album';
const FAMILY_ID = 'qu-family';

// Get tasks from localStorage
function getTasks() {
  return JSON.parse(localStorage.getItem(TASK_KEY) || '[]');
}
function setTasks(tasks) {
  localStorage.setItem(TASK_KEY, JSON.stringify(tasks));
}

// Sync tasks from backend
async function syncTasksFromBackend() {
  try {
    const response = await fetch(`/api/tasks?family=${FAMILY_ID}`);
    if (response.ok) {
      const data = await response.json();
      const tasks = data.tasks || [];
      setTasks(tasks);
      return tasks;
    } else {
      console.warn('Failed to sync tasks from backend, using localStorage');
      return getTasks();
    }
  } catch (error) {
    console.error('Error syncing tasks:', error);
    return getTasks(); // Fallback to localStorage
  }
}

// Create task on backend
async function createTaskOnBackend(title, forWho, note = '') {
  try {
    const response = await fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        familyId: FAMILY_ID,
        title: title,
        forWho: forWho,
        note: note
      })
    });
    
    if (response.ok) {
      const data = await response.json();
      return data.task;
    } else {
      console.warn('Failed to create task on backend');
      return null;
    }
  } catch (error) {
    console.error('Error creating task on backend:', error);
    return null;
  }
}

// Update task on backend
async function updateTaskOnBackend(taskId, updates) {
  try {
    const response = await fetch('/api/tasks', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        familyId: FAMILY_ID,
        taskId: taskId,
        ...updates
      })
    });
    
    if (response.ok) {
      const data = await response.json();
      return data.task;
    } else {
      console.warn('Failed to update task on backend');
      return null;
    }
  } catch (error) {
    console.error('Error updating task on backend:', error);
    return null;
  }
}
function getAlbum() {
  return JSON.parse(localStorage.getItem(ALBUM_KEY) || '[]');
}
function setAlbum(album) {
  localStorage.setItem(ALBUM_KEY, JSON.stringify(album));
}

function renderParentTasks() {
  const tasks = getTasks();
  let html = '';
  tasks.forEach((task, idx) => {
    html += `<div>
      <span class="${task.done ? 'task-done' : ''}">${task.title} (${task.forWho})</span>
      <button onclick="finishTask(${idx})" ${task.done ? 'disabled' : ''}>${task.done ? 'Completed' : 'Photo Done'}</button>
    </div>`;
  });
  document.getElementById('parent-tasks').innerHTML = html;
}

async function loadAndRenderParentTasks() {
  await syncTasksFromBackend();
  renderParentTasks();
}

window.finishTask = async function(idx) {
  const tasks = getTasks();
  const task = tasks[idx];
  
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.onchange = function() {
    if(input.files && input.files[0]) {
      const reader = new FileReader();
      reader.onload = async function(e) {
        const album = getAlbum();
        album.unshift({
          img: e.target.result,
          desc: task.title + ' / ' + task.forWho,
          time: new Date().toLocaleString()
        });
        setAlbum(album);
        
        // Update task locally
        tasks[idx].done = true;
        tasks[idx].completedAt = new Date().toISOString();
        setTasks(tasks);
        
        // Update task on backend
        if (task.taskId) {
          await updateTaskOnBackend(task.taskId, {
            done: true,
            completedAt: tasks[idx].completedAt
          });
        }
        
        renderParentTasks();
        alert('Task completed and photo uploaded to family album!');
      };
      reader.readAsDataURL(input.files[0]);
    }
  };
  input.click();
}

function renderChildTasks() {
  const tasks = getTasks();
  let html = '';
  tasks.forEach((task, idx) => {
    html += `<div>
      <span class="${task.done ? 'task-done' : ''}">${task.title} (${task.forWho})</span>
      <span>${task.done ? '✅' : ''}</span>
    </div>`;
  });
  document.getElementById('child-tasks').innerHTML = html;
}

async function loadAndRenderChildTasks() {
  await syncTasksFromBackend();
  renderChildTasks();
}

window.addTask = async function() {
  const title = document.getElementById('task-title').value.trim();
  const forWho = document.getElementById('task-for').value.trim();
  if(!title || !forWho) {
    alert('Please fill in both task name and assignee');
    return;
  }
  
  // Create task on backend
  const newTask = await createTaskOnBackend(title, forWho);
  
  if (newTask) {
    // Backend succeeded, sync from backend
    await syncTasksFromBackend();
  } else {
    // Backend failed, fall back to localStorage only
    const tasks = getTasks();
    tasks.push({title, forWho, done: false});
    setTasks(tasks);
  }
  
  renderChildTasks();
  document.getElementById('task-title').value = '';
  document.getElementById('task-for').value = '';
}

function renderAlbum() {
  const album = getAlbum();
  let html = '';
  album.forEach(item => {
    html += `<div>
      <img class="album-photo" src="${item.img}">
      <div>${item.desc}</div>
      <div style="color:#bbb;font-size:12px;">${item.time}</div>
    </div>`;
  });
  document.getElementById('album').innerHTML = html || 'No photos yet';
}

document.addEventListener('DOMContentLoaded', () => {
  if(document.getElementById('parent-tasks')) loadAndRenderParentTasks();
  if(document.getElementById('child-tasks')) loadAndRenderChildTasks();
  if(document.getElementById('album')) renderAlbum();
});