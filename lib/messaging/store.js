const fs = require("fs");
const path = require("path");
const { createThread, createMessage } = require("./models");
const {
  draftLandlordReply,
  summarizeThread,
  extractActionItems,
} = require("./assistant");

const defaultData = () => ({ threads: [] });

class MessagingStore {
  constructor(filePath) {
    this.filePath = filePath;
    this.data = defaultData();
    this.loaded = false;
  }

  load() {
    if (this.loaded) return this.data;

    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    if (fs.existsSync(this.filePath)) {
      const raw = fs.readFileSync(this.filePath, "utf8");
      this.data = { ...defaultData(), ...JSON.parse(raw) };
    } else {
      this.save();
    }

    this.loaded = true;
    return this.data;
  }

  save() {
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(this.filePath, JSON.stringify(this.data, null, 2));
  }

  listThreads() {
    return this.load().threads.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  getThread(threadId) {
    return this.load().threads.find((t) => t.id === threadId) || null;
  }

  refreshThreadMeta(thread) {
    thread.summary = summarizeThread(thread.messages);
    thread.actionItems = extractActionItems(thread.messages);
    thread.updatedAt = new Date().toISOString();
  }

  createThread(input) {
    const thread = createThread(input);
    this.load().threads.push(thread);
    this.save();
    return thread;
  }

  addMessage(threadId, input) {
    const thread = this.getThread(threadId);
    if (!thread) throw new Error("thread not found");
    const message = createMessage(input);
    thread.messages.push(message);
    this.refreshThreadMeta(thread);
    this.save();
    return message;
  }

  createDraftReply(threadId) {
    const thread = this.getThread(threadId);
    if (!thread) throw new Error("thread not found");
    const draft = draftLandlordReply(thread.messages);
    const message = createMessage({
      author: "landlord",
      body: draft.body,
      draft: true,
    });
    message.tone = draft.tone;
    message.requiresReview = draft.requiresReview;
    thread.messages.push(message);
    this.refreshThreadMeta(thread);
    this.save();
    return { message, thread };
  }

  approveDraft(threadId, messageId) {
    const thread = this.getThread(threadId);
    if (!thread) throw new Error("thread not found");
    const message = thread.messages.find((m) => m.id === messageId);
    if (!message || !message.draft) throw new Error("draft not found");
    message.draft = false;
    message.sentAt = new Date().toISOString();
    message.requiresReview = false;
    this.refreshThreadMeta(thread);
    this.save();
    return message;
  }
}

module.exports = { MessagingStore, defaultData };
