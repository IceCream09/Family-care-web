const TASK_KEY = 'family-tasks';
const ALBUM_KEY = 'family-album';

// Get tasks
function getTasks() {
  return JSON.parse(localStorage.getItem(TASK_KEY) || '[]');
}
function setTasks(tasks) {
  localStorage.setItem(TASK_KEY, JSON.stringify(tasks));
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

window.finishTask = function(idx) {
  const tasks = getTasks();
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.onchange = function() {
    if(input.files && input.files[0]) {
      const reader = new FileReader();
      reader.onload = function(e) {
        const album = getAlbum();
        album.unshift({
          img: e.target.result,
          desc: tasks[idx].title + ' / ' + tasks[idx].forWho,
          time: new Date().toLocaleString()
        });
        setAlbum(album);
        tasks[idx].done = true;
        setTasks(tasks);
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

window.addTask = function() {
  const title = document.getElementById('task-title').value.trim();
  const forWho = document.getElementById('task-for').value.trim();
  if(!title || !forWho) {
    alert('Please fill in both task name and assignee');
    return;
  }
  const tasks = getTasks();
  tasks.push({title, forWho, done: false});
  setTasks(tasks);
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
  if(document.getElementById('parent-tasks')) renderParentTasks();
  if(document.getElementById('child-tasks')) renderChildTasks();
  if(document.getElementById('album')) renderAlbum();
});