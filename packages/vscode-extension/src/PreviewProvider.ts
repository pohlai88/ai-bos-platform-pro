import * as vscode from 'vscode';
import * as http from 'http';
import * as https from 'https';
import * as url from 'url';
import {
  PreviewConfig,
  PreviewConfigSchema,
  PreviewProvider as IPreviewProvider,
  PreviewError,
} from './types';

/**
 * Preview Provider for AI-BOS applications
 *
 * Manages live preview functionality, including local development server
 * and integration with the AI-BOS platform for testing.
 */
export class PreviewProvider implements IPreviewProvider {
  private activePreviews: Map<string, { config: PreviewConfig; server?: http.Server }> = new Map();
  private outputChannel: vscode.OutputChannel;

  constructor() {
    this.outputChannel = vscode.window.createOutputChannel('AI-BOS Preview');
  }

  /**
   * Starts a preview for the given URI
   */
  async start(uri: vscode.Uri, config: PreviewConfig): Promise<void> {
    try {
      // Validate configuration
      const validatedConfig = PreviewConfigSchema.parse(config);

      const key = uri.toString();

      // Check if preview is already running
      if (this.activePreviews.has(key)) {
        throw new PreviewError('Preview is already running for this file', validatedConfig);
      }

      this.outputChannel.appendLine(
        `Starting preview for ${uri.fsPath} on port ${validatedConfig.port}`
      );

      // Create preview configuration
      this.activePreviews.set(key, { config: validatedConfig });

      // Start local development server
      await this.startLocalServer(uri, validatedConfig);

      // Open in browser if configured
      if (validatedConfig.openInBrowser) {
        await this.openInBrowser(validatedConfig.port);
      }

      // Show success message
      vscode.window.showInformationMessage(
        `Preview started on http://localhost:${validatedConfig.port}`
      );
    } catch (error) {
      throw new PreviewError(
        `Failed to start preview: ${error instanceof Error ? error.message : 'Unknown error'}`,
        config
      );
    }
  }

  /**
   * Stops the preview for the given URI
   */
  async stop(uri: vscode.Uri): Promise<void> {
    const key = uri.toString();
    const preview = this.activePreviews.get(key);

    if (!preview) {
      throw new PreviewError('No active preview found for this file', { port: 0 });
    }

    try {
      // Stop local server
      if (preview.server) {
        preview.server.close();
        this.outputChannel.appendLine(`Stopped preview server on port ${preview.config.port}`);
      }

      // Remove from active previews
      this.activePreviews.delete(key);

      vscode.window.showInformationMessage('Preview stopped');
    } catch (error) {
      throw new PreviewError(
        `Failed to stop preview: ${error instanceof Error ? error.message : 'Unknown error'}`,
        preview.config
      );
    }
  }

  /**
   * Gets the status of the preview for the given URI
   */
  async getStatus(uri: vscode.Uri): Promise<'starting' | 'started' | 'stopped' | 'error'> {
    const key = uri.toString();
    const preview = this.activePreviews.get(key);

    if (!preview) {
      return 'stopped';
    }

    if (preview.server) {
      return 'started';
    }

    return 'starting';
  }

  /**
   * Starts a local development server for the preview
   */
  private async startLocalServer(uri: vscode.Uri, config: PreviewConfig): Promise<void> {
    return new Promise((resolve, reject) => {
      const server = http.createServer((req, res) => {
        this.handlePreviewRequest(req, res, uri, config);
      });

      server.listen(config.port, 'localhost', () => {
        this.outputChannel.appendLine(`Preview server listening on port ${config.port}`);

        // Store server reference
        const key = uri.toString();
        const preview = this.activePreviews.get(key);
        if (preview) {
          preview.server = server;
        }

        resolve();
      });

      server.on('error', (error) => {
        this.outputChannel.appendLine(`Preview server error: ${error.message}`);
        reject(error);
      });
    });
  }

  /**
   * Handles incoming requests to the preview server
   */
  private handlePreviewRequest(
    req: http.IncomingMessage,
    res: http.ServerResponse,
    uri: vscode.Uri,
    config: PreviewConfig
  ): void {
    const parsedUrl = url.parse(req.url || '/', true);
    const path = parsedUrl.pathname || '/';

    this.outputChannel.appendLine(`Preview request: ${req.method} ${path}`);

    // Handle different routes
    if (path === '/') {
      this.servePreviewPage(req, res, uri, config);
    } else if (path === '/api/manifest') {
      this.serveManifest(req, res, uri);
    } else if (path === '/api/preview') {
      this.servePreviewData(req, res, uri, config);
    } else if (path.startsWith('/static/')) {
      this.serveStaticFiles(req, res, uri, path);
    } else {
      this.serve404(req, res);
    }
  }

  /**
   * Serves the main preview page
   */
  private servePreviewPage(
    req: http.IncomingMessage,
    res: http.ServerResponse,
    uri: vscode.Uri,
    config: PreviewConfig
  ): void {
    const html = this.generatePreviewHTML(uri, config);

    res.writeHead(200, {
      'Content-Type': 'text/html',
      'Content-Length': Buffer.byteLength(html),
    });

    res.end(html);
  }

  /**
   * Serves the manifest data
   */
  private serveManifest(
    req: http.IncomingMessage,
    res: http.ServerResponse,
    uri: vscode.Uri
  ): void {
    vscode.workspace
      .openTextDocument(uri)
      .then((document) => {
        try {
          const manifest = JSON.parse(document.getText());

          res.writeHead(200, {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
          });

          res.end(JSON.stringify(manifest));
        } catch (error) {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Invalid manifest' }));
        }
      })
      .catch((error) => {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Failed to read manifest' }));
      });
  }

  /**
   * Serves preview data
   */
  private servePreviewData(
    req: http.IncomingMessage,
    res: http.ServerResponse,
    uri: vscode.Uri,
    config: PreviewConfig
  ): void {
    const data = {
      manifest: uri.fsPath,
      environment: config.environment,
      hotReload: config.hotReload,
      timestamp: Date.now(),
    };

    res.writeHead(200, {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
    });

    res.end(JSON.stringify(data));
  }

  /**
   * Serves static files
   */
  private serveStaticFiles(
    req: http.IncomingMessage,
    res: http.ServerResponse,
    uri: vscode.Uri,
    path: string
  ): void {
    // Extract file path from static route
    const filePath = path.replace('/static/', '');
    const fullPath = vscode.Uri.joinPath(uri, '..', filePath);

    vscode.workspace.fs
      .readFile(fullPath)
      .then((buffer) => {
        const ext = filePath.split('.').pop()?.toLowerCase();
        const contentType = this.getContentType(ext);

        res.writeHead(200, {
          'Content-Type': contentType,
          'Content-Length': buffer.length,
        });

        res.end(buffer);
      })
      .catch((error) => {
        this.serve404(req, res);
      });
  }

  /**
   * Serves 404 error
   */
  private serve404(req: http.IncomingMessage, res: http.ServerResponse): void {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not Found');
  }

  /**
   * Generates the preview HTML page
   */
  private generatePreviewHTML(uri: vscode.Uri, config: PreviewConfig): string {
    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>AI-BOS App Preview</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            margin: 0;
            padding: 20px;
            background: #f5f5f5;
        }
        .preview-container {
            max-width: 1200px;
            margin: 0 auto;
            background: white;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            overflow: hidden;
        }
        .preview-header {
            background: #007acc;
            color: white;
            padding: 15px 20px;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }
        .preview-title {
            font-size: 18px;
            font-weight: 600;
        }
        .preview-status {
            font-size: 14px;
            opacity: 0.9;
        }
        .preview-content {
            padding: 20px;
            min-height: 400px;
        }
        .preview-info {
            background: #f8f9fa;
            border: 1px solid #e9ecef;
            border-radius: 4px;
            padding: 15px;
            margin-bottom: 20px;
        }
        .preview-info h3 {
            margin: 0 0 10px 0;
            color: #495057;
        }
        .preview-info p {
            margin: 5px 0;
            color: #6c757d;
        }
        .preview-frame {
            width: 100%;
            height: 500px;
            border: 1px solid #dee2e6;
            border-radius: 4px;
        }
        .hot-reload-indicator {
            position: fixed;
            top: 20px;
            right: 20px;
            background: #28a745;
            color: white;
            padding: 8px 12px;
            border-radius: 4px;
            font-size: 12px;
            display: none;
        }
    </style>
</head>
<body>
    <div class="preview-container">
        <div class="preview-header">
            <div class="preview-title">AI-BOS App Preview</div>
            <div class="preview-status">Environment: ${config.environment}</div>
        </div>
        <div class="preview-content">
            <div class="preview-info">
                <h3>Preview Information</h3>
                <p><strong>Manifest:</strong> ${uri.fsPath}</p>
                <p><strong>Port:</strong> ${config.port}</p>
                <p><strong>Hot Reload:</strong> ${config.hotReload ? 'Enabled' : 'Disabled'}</p>
                <p><strong>Environment:</strong> ${config.environment}</p>
            </div>
            <iframe 
                class="preview-frame" 
                src="http://localhost:${config.port}/app"
                title="AI-BOS App Preview">
            </iframe>
        </div>
    </div>
    
    <div class="hot-reload-indicator" id="hotReloadIndicator">
        Hot Reload: Updated
    </div>

    <script>
        // Hot reload functionality
        if (${config.hotReload}) {
            const indicator = document.getElementById('hotReloadIndicator');
            const iframe = document.querySelector('.preview-frame');
            
            // Check for updates every 2 seconds
            setInterval(async () => {
                try {
                    const response = await fetch('/api/preview');
                    const data = await response.json();
                    
                    // Check if manifest has changed
                    const manifestResponse = await fetch('/api/manifest');
                    const manifest = await manifestResponse.json();
                    
                    // Show update indicator
                    indicator.style.display = 'block';
                    setTimeout(() => {
                        indicator.style.display = 'none';
                    }, 2000);
                    
                    // Reload iframe
                    iframe.src = iframe.src;
                    
                } catch (error) {
                    console.error('Hot reload check failed:', error);
                }
            }, 2000);
        }
    </script>
</body>
</html>`;
  }

  /**
   * Opens the preview in the default browser
   */
  private async openInBrowser(port: number): Promise<void> {
    const url = `http://localhost:${port}`;

    try {
      await vscode.env.openExternal(vscode.Uri.parse(url));
    } catch (error) {
      this.outputChannel.appendLine(
        `Failed to open browser: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Gets content type for file extension
   */
  private getContentType(ext?: string): string {
    switch (ext) {
      case 'js':
        return 'application/javascript';
      case 'css':
        return 'text/css';
      case 'html':
        return 'text/html';
      case 'json':
        return 'application/json';
      case 'png':
        return 'image/png';
      case 'jpg':
      case 'jpeg':
        return 'image/jpeg';
      case 'gif':
        return 'image/gif';
      case 'svg':
        return 'image/svg+xml';
      default:
        return 'text/plain';
    }
  }

  /**
   * Gets all active previews
   */
  getActivePreviews(): Map<string, PreviewConfig> {
    const result = new Map<string, PreviewConfig>();

    for (const [key, preview] of this.activePreviews) {
      result.set(key, preview.config);
    }

    return result;
  }

  /**
   * Stops all active previews
   */
  async stopAll(): Promise<void> {
    const uris = Array.from(this.activePreviews.keys()).map((key) => vscode.Uri.parse(key));

    for (const uri of uris) {
      await this.stop(uri);
    }
  }

  /**
   * Disposes the provider and cleans up resources
   */
  dispose(): void {
    this.stopAll().then(() => {
      this.outputChannel.dispose();
    });
  }
}
