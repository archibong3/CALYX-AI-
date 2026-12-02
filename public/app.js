const messagesEl = document.getElementById("messages");
const input = document.getElementById("messageInput");
const sendBtn = document.getElementById("sendBtn");
const welcome = document.getElementById("welcome");
const historyEl = document.getElementById("history");
const sidebar = document.getElementById("sidebar");

let chats = JSON.parse(
  localStorage.getItem("calyx_chats") || "[]"
);

let currentChat = null;
let busy = false;

function saveChats() {
  localStorage.setItem(
    "calyx_chats",
    JSON.stringify(chats)
  );
}

function newChat() {
  currentChat = {
    id: Date.now(),
    title: "New conversation",
    messages: []
  };

  chats.unshift(currentChat);

  messagesEl.innerHTML = "";
  welcome.style.display = "block";

  saveChats();
  renderHistory();
  sidebar.classList.remove("open");
}

function renderHistory() {
  historyEl.innerHTML = "";

  chats.forEach(chat => {
    const button = document.createElement("button");

    button.className = "history-item";
    button.textContent = "◈ " + chat.title;

    button.onclick = () => loadChat(chat.id);

    historyEl.appendChild(button);
  });
}

function loadChat(id) {
  currentChat = chats.find(chat => chat.id === id);

  if (!currentChat) return;

  messagesEl.innerHTML = "";

  welcome.style.display =
    currentChat.messages.length ? "none" : "block";

  currentChat.messages.forEach(message => {
    addMessage(message.role, message.content);
  });

  sidebar.classList.remove("open");
}

function addMessage(role, content) {
  welcome.style.display = "none";

  const wrapper = document.createElement("div");
  wrapper.className = "message " + role;

  const avatar = document.createElement("div");
  avatar.className = "message-avatar";
  avatar.textContent = role === "user" ? "Y" : "C";

  const contentEl = document.createElement("div");
  contentEl.className = "message-content";

  // Plain text rendering prevents HTML injection.
  const paragraph = document.createElement("p");
  paragraph.textContent = content;

  contentEl.appendChild(paragraph);
  wrapper.appendChild(avatar);
  wrapper.appendChild(contentEl);

  messagesEl.appendChild(wrapper);

  document.getElementById("chatArea").scrollTop =
    document.getElementById("chatArea").scrollHeight;
}

async function sendMessage(text) {
  text = text.trim();

  if (!text || busy) return;

  if (!currentChat) {
    currentChat = {
      id: Date.now(),
      title: text.slice(0, 30),
      messages: []
    };

    chats.unshift(currentChat);
  }

  currentChat.title =
    currentChat.messages.length === 0
      ? text.slice(0, 30)
      : currentChat.title;

  currentChat.messages.push({
    role: "user",
    content: text
  });

  addMessage("user", text);

  input.value = "";
  input.style.height = "auto";

  busy = true;
  sendBtn.disabled = true;

  const loading = document.createElement("div");
  loading.className = "message typing";
  loading.textContent = "CALYX AI is thinking...";
  messagesEl.appendChild(loading);

  try {
    const response = await fetch("/api/chat", {
      method: "POST",

      headers: {
        "Content-Type": "application/json"
      },

      body: JSON.stringify({
        messages: currentChat.messages.slice(-20)
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Something went wrong.");
    }

    loading.remove();

    currentChat.messages.push({
      role: "assistant",
      content: data.reply
    });

    addMessage("assistant", data.reply);

    saveChats();
    renderHistory();

  } catch (error) {
    loading.remove();

    addMessage(
      "assistant",
      "Sorry, CALYX AI couldn't connect. " + error.message
    );

  } finally {
    busy = false;
    sendBtn.disabled = false;
    input.focus();
  }
}

sendBtn.addEventListener("click", () => {
  sendMessage(input.value);
});

input.addEventListener("keydown", event => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    sendMessage(input.value);
  }
});

input.addEventListener("input", () => {
  input.style.height = "auto";

  input.style.height =
    Math.min(input.scrollHeight, 140) + "px";
});

document.getElementById("newChat").onclick = newChat;

document.getElementById("mobileNew").onclick = newChat;

document.getElementById("menuBtn").onclick = () => {
  sidebar.classList.toggle("open");
};

document.querySelectorAll(".suggestion").forEach(button => {
  button.addEventListener("click", () => {
    sendMessage(button.dataset.prompt);
  });
});

renderHistory();

if (chats.length > 0) {
  loadChat(chats[0].id);
} else {
  newChat();
    }
