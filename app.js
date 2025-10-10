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

window.finishTask = async function(idx) {
  const tasks = getTasks();
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.onchange = async function() {
    if(input.files && input.files[0]) {
      const file = input.files[0];
      const reader = new FileReader();
      
      reader.onload = async function(e) {
        const dataUrl = e.target.result;
        let photoPath = '';
        let uploadedToCloud = false;

        // Try to upload to Azure Storage
        try {
          const userId = 'default-user'; // You can make this dynamic based on login
          const uploadResult = await getUploadUrl(userId, file.name, file.type);
          
          if (uploadResult) {
            // Upload file to Azure Blob using SAS URL
            await uploadToBlob(uploadResult.sasUrl, file, file.type);
            photoPath = uploadResult.blobPath;
            uploadedToCloud = true;

            // Log task to Azure Table
            await logTask({
              userId: userId,
              date: new Date().toISOString().split('T')[0],
              taskType: 'photo',
              title: tasks[idx].title,
              caption: tasks[idx].forWho,
              photoPath: photoPath
            });
          }
        } catch (err) {
          console.warn('Cloud upload failed, falling back to localStorage:', err);
          // Continue with localStorage fallback
        }

        // Always save to localStorage for offline access
        const album = getAlbum();
        album.unshift({
          img: uploadedToCloud ? null : dataUrl, // Don't store base64 if uploaded to cloud
          cloudUrl: uploadedToCloud ? photoPath : null,
          desc: tasks[idx].title + ' / ' + tasks[idx].forWho,
          time: new Date().toLocaleString()
        });
        setAlbum(album);
        tasks[idx].done = true;
        setTasks(tasks);
        renderParentTasks();
        
        const message = uploadedToCloud 
          ? 'Task completed and photo uploaded to cloud storage!'
          : 'Task completed and photo saved locally!';
        alert(message);
      };
      
      reader.readAsDataURL(file);
    }
  };
  input.click();
}

// Helper function to get upload URL from backend
async function getUploadUrl(userId, filename, contentType) {
  try {
    const response = await fetch('/api/getUploadUrl', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ userId, filename, contentType })
    });
    
    if (!response.ok) {
      throw new Error(`Failed to get upload URL: ${response.status}`);
    }
    
    return await response.json();
  } catch (err) {
    console.error('Error getting upload URL:', err);
    return null;
  }
}

// Helper function to upload file to blob storage
async function uploadToBlob(sasUrl, file, contentType) {
  const response = await fetch(sasUrl, {
    method: 'PUT',
    headers: {
      'x-ms-blob-type': 'BlockBlob',
      'Content-Type': contentType
    },
    body: file
  });
  
  if (!response.ok) {
    throw new Error(`Failed to upload to blob: ${response.status}`);
  }
}

// Helper function to log task to backend
async function logTask(taskData) {
  try {
    const response = await fetch('/api/logTask', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(taskData)
    });
    
    if (!response.ok) {
      throw new Error(`Failed to log task: ${response.status}`);
    }
    
    return await response.json();
  } catch (err) {
    console.error('Error logging task:', err);
    return null;
  }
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
    // Use cloud URL if available, otherwise use local base64 data
    const imgSrc = item.cloudUrl ? item.cloudUrl : item.img;
    html += `<div>
      <img class="album-photo" src="${imgSrc}">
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