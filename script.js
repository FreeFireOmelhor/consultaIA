// Chat history array
let chatHistory = [];
let isDarkMode = false;

// DOM elements
const chatHistoryEl = document.getElementById('chatHistory');
const promptInput = document.getElementById('promptInput');
const modelSelect = document.getElementById('modelSelect');
const btnEnviar = document.getElementById('btnEnviar');
const loadingEl = document.getElementById('loading');
const themeToggle = document.getElementById('themeToggle');
const clearChatBtn = document.getElementById('clearChat');
const clearInputBtn = document.getElementById('btnClearInput');
const errorToast = document.getElementById('errorToast');

// Expose functions globally for onclick
window.copyMessage = function(messageId) {
  const message = chatHistory.find(m => m.id === messageId);
  if (message) {
    navigator.clipboard.writeText(message.text).then(() => {
      showToast('Copiado!');
    });
  }
};

window.generatePDF = function() {
  const { jsPDF } = window.jspdf;
  const lastAIResponse = chatHistory.filter(m => m.sender === 'ai').pop();
  
  if (!lastAIResponse) return;
  
  const doc = new jsPDF();
  doc.setFontSize(18);
  doc.text('Gemini AI Response', 20, 20);
  
  doc.setFontSize(12);
  const prevMsg = chatHistory[chatHistory.length - 2];
  const splitTitle = doc.splitTextToSize(`Pergunta: ${prevMsg ? prevMsg.text : ''}`, 170);
  doc.text(splitTitle, 20, 40);
  
  doc.setFontSize(10);
  const splitResponse = doc.splitTextToSize(lastAIResponse.text, 170);
  doc.text(splitResponse, 20, 70);
  
  doc.save('gemini-response.pdf');
};

// Event listeners
promptInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    enviarPergunta();
  }
});

btnEnviar.addEventListener('click', enviarPergunta);
clearInputBtn.addEventListener('click', () => promptInput.value = '');
themeToggle.addEventListener('click', toggleTheme);
clearChatBtn.addEventListener('click', clearChat);

function toggleTheme() {
  isDarkMode = !isDarkMode;
  document.documentElement.setAttribute('data-theme', isDarkMode ? 'dark' : 'light');
  themeToggle.textContent = isDarkMode ? '☀️' : '🌙';
  localStorage.setItem('darkMode', isDarkMode);
}

function clearChat() {
  chatHistory = [];
  chatHistoryEl.innerHTML = '';
  promptInput.value = '';
}

async function enviarPergunta() {
  const prompt = promptInput.value.trim();
  if (!prompt) {
    showError('Digite uma pergunta!');
    return;
  }

  // Add user message
  addMessage(prompt, 'user');
  promptInput.value = '';
  btnEnviar.disabled = true;
  loadingEl.style.display = 'block';
  chatHistoryEl.scrollTop = chatHistoryEl.scrollHeight;

  try {
    const response = await fetch('/perguntar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, modelo: modelSelect.value })
    });

    const data = await response.json();
    
    if (response.ok) {
      addMessage(data.text || 'Sem resposta.', 'ai');
    } else {
      throw new Error(data.error || 'Erro do servidor');
    }
  } catch (error) {
    console.error('Error:', error);
    showError(error.message || 'Falha na conexão');
  } finally {
    btnEnviar.disabled = false;
    loadingEl.style.display = 'none';
    chatHistoryEl.scrollTop = chatHistoryEl.scrollHeight;
  }
}

function addMessage(text, sender) {
  const messageId = Date.now() + Math.random().toString(36).substr(2, 9);
  const time = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  
  const messageEl = document.createElement('div');
  messageEl.className = `message ${sender}`;
  messageEl.innerHTML = `
    <div class="message-content">
      <div style="white-space: pre-wrap; line-height: 1.6;">${text.replace(/</g, '<').replace(/>/g, '>')}</div>
      <div class="message-meta">${time}</div>
      <div class="message-actions">
        <button class="copy-btn" onclick="copyMessage('${messageId}')">📋 Copy</button>
        ${sender === 'ai' ? '<button class="copy-btn" onclick="generatePDF()">📄 PDF</button>' : ''}
      </div>
    </div>
  `;
  
  chatHistoryEl.appendChild(messageEl);
  chatHistory.push({ text, sender, id: messageId });
}

function showError(message) {
  errorToast.textContent = message;
  errorToast.className = 'toast error';
  errorToast.style.display = 'block';
  setTimeout(() => errorToast.style.display = 'none', 5000);
}

function showToast(message) {
  errorToast.textContent = message;
  errorToast.className = 'toast';
  errorToast.style.display = 'block';
  setTimeout(() => errorToast.style.display = 'none', 3000);
}

// Init theme
if (localStorage.getItem('darkMode') === 'true') {
  isDarkMode = true;
  document.documentElement.setAttribute('data-theme', 'dark');
  themeToggle.textContent = '☀️';
}
