const { Command } = require('commander');
const chalk = require('chalk');
const express = require('express');
const path = require('path');
const fs = require('fs');

const program = new Command();

program
  .name('serve')
  .description('Simple HTTP static server')
  .version('1.0.0');

program
  .command('start [dir]')
  .description('Start static server')
  .option('-p, --port <port>', 'Port number', '3000')
  .option('-o, --open', 'Open browser')
  .action((dir = '.', options) => {
    const app = express();
    const root = path.resolve(dir);

    // Enable CORS
    app.use((req, res, next) => {
      res.header('Access-Control-Allow-Origin', '*');
      res.header('Access-Control-Allow-Headers', '*');
      next();
    });

    // Logging
    app.use((req, res, next) => {
      const timestamp = new Date().toISOString();
      console.log(chalk.gray(`${timestamp} ${req.method} ${req.url}`));
      next();
    });

    // Serve static files
    app.use(express.static(root));

    // Directory listing
    app.use((req, res) => {
      const fullPath = path.join(root, req.path);
      if (fs.existsSync(fullPath) && fs.statSync(fullPath).isDirectory()) {
        const files = fs.readdirSync(fullPath).map(file => {
          const stat = fs.statSync(path.join(fullPath, file));
          return {
            name: file,
            isDir: stat.isDirectory(),
            size: stat.isDirectory() ? '-' : formatSize(stat.size)
          };
        });

        res.send(generateIndex(req.path, files));
      } else {
        res.status(404).send('Not found');
      }
    });

    app.listen(options.port, () => {
      console.log(chalk.cyan(`\n🌐 Server running:`));
      console.log(chalk.green(`   http://localhost:${options.port}`));
      console.log(chalk.gray(`   Serving: ${root}\n`));
    });
  });

function formatSize(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function generateIndex(currentPath, files) {
  const items = files.map(f => {
    const icon = f.isDir ? '📁' : '📄';
    const href = currentPath === '/' ? f.name : `${currentPath}/${f.name}`;
    return `<tr><td>${icon}</td><td><a href="${href}">${f.name}</a></td><td>${f.size}</td></tr>`;
  }).join('');

  return `<!DOCTYPE html>
<html>
<head>
  <title>Index of ${currentPath}</title>
  <style>
    body { font-family: sans-serif; max-width: 800px; margin: 40px auto; padding: 0 20px; }
    table { width: 100%; border-collapse: collapse; }
    td { padding: 8px; border-bottom: 1px solid #eee; }
    a { text-decoration: none; color: #0066cc; }
    a:hover { text-decoration: underline; }
  </style>
</head>
<body>
  <h2>Index of ${currentPath}</h2>
  <table>${items}</table>
</body>
</html>`;
}

program.parse();
