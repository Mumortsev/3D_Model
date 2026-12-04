import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const cwd = await mkdtemp(join(tmpdir(), 'forma-mcp-'));
const server = fileURLToPath(new URL('../node_modules/forma-3d/bin/forma-mcp.mjs', import.meta.url));
const client = new Client({ name: '3d-model-workspace', version: '0.1.0' });
const transport = new StdioClientTransport({ command: process.execPath, args: [server], cwd, stderr: 'inherit' });

async function call(name, args) {
  const result = await client.callTool({ name, arguments: args }, undefined, { timeout: 10000 });
  assert.ok(!result.isError, JSON.stringify(result.content));
  return JSON.stringify(result.content);
}

try {
  await client.connect(transport, { timeout: 10000 });
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map(tool => tool.name).sort(), ['eval', 'export', 'inspect', 'tx']);
  assert.match(await call('eval', { code: 'units("mm")\nprobe = box(20, 10, 5)', strict: true }), /WT=ok/);
  assert.match(await call('inspect', { part: 'probe' }), /probe/);
  await call('export', { paths: ['probe.glb', 'probe.png'], view: 'iso' });
  assert.equal((await readFile(join(cwd, 'probe.glb'))).toString('ascii', 0, 4), 'glTF');
  assert.equal((await readFile(join(cwd, 'probe.png'))).subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  await call('tx', { action: 'reset' });
  console.log('Forma MCP: stdio, eval, inspect, export GLB/PNG, tx OK');
} finally {
  await transport.close();
  await rm(cwd, { force: true, recursive: true });
}
