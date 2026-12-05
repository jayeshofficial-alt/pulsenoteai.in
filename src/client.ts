// client.js
// Client-side rendering utility for chat messages matching server response schema:
// { type: "text", text: string } or { type: "image", text: string, imageUrl: string }

function isSafeMediaUrl(url?: string): url is string {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('data:image/') ||
    trimmed.startsWith('/')
  );
}

export function renderMessage(data: { type?: string; text?: string; imageUrl?: string }) {
  const chatContainer = document.getElementById("chat");
  if (!chatContainer) {
    console.warn("Element with id 'chat' not found in DOM");
    return;
  }

  const div = document.createElement("div");
  div.className = "bot-message";
  const p = document.createElement("p");
  p.textContent = data.text || "";
  div.appendChild(p);
  if (data.type === "image" && isSafeMediaUrl(data.imageUrl)) {
    const img = document.createElement("img");
    img.src = data.imageUrl;
    img.alt = "Generated image";
    img.style.cssText = "max-width:100%;border-radius:8px";
    div.appendChild(img);
  }
  chatContainer.appendChild(div);
}

if (typeof window !== "undefined") {
  (window as any).renderMessage = renderMessage;
}

export default renderMessage;
