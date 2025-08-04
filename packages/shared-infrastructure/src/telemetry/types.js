// Telemetry Types for AI-BOS
// Transport implementations
export class ConsoleTransport {
  name = 'console';
  async send(event) {
    console.log(`[Telemetry] ${event.type.toUpperCase()}: ${event.name} = ${event.value}`);
  }
}
export class FileTransport {
  name = 'file';
  filePath;
  constructor(filePath = './telemetry.log') {
    this.filePath = filePath;
  }
  async send(event) {
    const fs = await import('fs/promises');
    const logEntry = `${new Date().toISOString()} - ${JSON.stringify(event)}\n`;
    await fs.appendFile(this.filePath, logEntry);
  }
}
export class HTTPTransport {
  name = 'http';
  endpoint;
  headers;
  constructor(endpoint, headers = {}) {
    this.endpoint = endpoint;
    this.headers = {
      'Content-Type': 'application/json',
      ...headers,
    };
  }
  async send(event) {
    await fetch(this.endpoint, {
      method: 'POST',
      headers: this.headers,
      body: JSON.stringify(event),
    });
  }
}
//# sourceMappingURL=types.js.map
