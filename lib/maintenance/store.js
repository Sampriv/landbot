const fs = require("fs");
const path = require("path");
const { createTicket, TICKET_STATUSES, URGENCY_LEVELS } = require("./models");
const { triageRequest } = require("./triage");

const defaultData = () => ({ tickets: [] });

class MaintenanceStore {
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

  listTickets(filters = {}) {
    let tickets = this.load().tickets;
    if (filters.status) {
      tickets = tickets.filter((t) => t.status === filters.status);
    }
    if (filters.unitId) {
      tickets = tickets.filter((t) => t.unitId === filters.unitId);
    }
    return tickets.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  getTicket(ticketId) {
    return this.load().tickets.find((t) => t.id === ticketId) || null;
  }

  addTicket(input) {
    const ticket = createTicket(input);
    const triage = triageRequest(ticket);
    Object.assign(ticket, triage, { status: "triaged", updatedAt: new Date().toISOString() });
    this.load().tickets.push(ticket);
    this.save();
    return ticket;
  }

  updateTicket(ticketId, patch) {
    const ticket = this.getTicket(ticketId);
    if (!ticket) {
      throw new Error("ticket not found");
    }

    if (patch.status && TICKET_STATUSES.includes(patch.status)) {
      ticket.status = patch.status;
    }
    if (patch.operatorNotes !== undefined) {
      ticket.operatorNotes = String(patch.operatorNotes);
    }
    if (patch.urgency && URGENCY_LEVELS.includes(patch.urgency)) {
      ticket.urgency = patch.urgency;
    }

    ticket.updatedAt = new Date().toISOString();
    this.save();
    return ticket;
  }

  retriage(ticketId) {
    const ticket = this.getTicket(ticketId);
    if (!ticket) {
      throw new Error("ticket not found");
    }
    const triage = triageRequest(ticket);
    Object.assign(ticket, triage, { status: "triaged", updatedAt: new Date().toISOString() });
    this.save();
    return ticket;
  }
}

module.exports = { MaintenanceStore, defaultData };
