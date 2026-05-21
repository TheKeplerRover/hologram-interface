import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';

const STATE_FILE = join(tmpdir(), 'holo-state.json');

function readState() {
  try { return JSON.parse(readFileSync(STATE_FILE, 'utf8')); }
  catch { return { command: null, commandId: 0, status: 'idle', statusId: 0 }; }
}

export default function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');

  if (req.method === 'GET') {
    return res.status(200).json(readState());
  }

  if (req.method === 'POST') {
    let body = req.body;
    if (typeof body === 'string') {
      try { body = JSON.parse(body); } catch {
        return res.status(400).json({ error: 'Invalid JSON' });
      }
    }

    const current = readState();
    const next = { ...current };

    if (body?.command) {
      // 新指令到达：更新 command + 重置 status
      next.command = body.command.toString().trim();
      next.commandId = Date.now();
      next.status = 'idle';
      next.statusId = Date.now() + 1;
      // 可选：同时存入已生成的代码，display 端直接执行
      next.code = body.code ? body.code.toString() : null;
      next.codeId = next.commandId;
      next.preset = body.preset ? body.preset.toString() : null;
    } else if (body?.status) {
      // 状态变化（如 listening）：只更新 status
      next.status = body.status.toString();
      next.statusId = Date.now();
    } else {
      return res.status(400).json({ error: 'Missing command or status' });
    }

    writeFileSync(STATE_FILE, JSON.stringify(next));
    return res.status(200).json({ ok: true });
  }

  res.setHeader('Allow', 'GET, POST');
  return res.status(405).json({ error: 'Method not allowed' });
}
