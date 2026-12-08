const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const express = require('express');
const cloudinary = require('../config/cloudinary');

let server;
let base;
const originalUpload = cloudinary.uploader.upload;
before(async () => {
  const app = express();
  app.use('/files', require('../routes/fileRoutes'));
  app.use((error, req, res, next) => {
    res.status(error.code === 'LIMIT_FILE_SIZE' ? 413 : 500).json({ error: error.code });
  });
  server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
  cloudinary.uploader.upload = originalUpload;
  await new Promise(resolve => server.close(resolve));
});

async function upload(name, bytes = 'test') {
  const form = new FormData();
  form.append('file', new Blob([bytes]), name);
  return fetch(`${base}/files/upload`, { method: 'POST', body: form });
}

test('audio uses the video resource type and successful uploads remove temporary files', async () => {
  let temporaryPath;
  cloudinary.uploader.upload = async (path, options) => {
    temporaryPath = path;
    assert.equal(options.resource_type, 'video');
    return { secure_url: 'https://res.cloudinary.com/test/audio.mp3' };
  };
  const response = await upload('recording.mp3');
  assert.equal(response.status, 200);
  assert.equal((await response.json()).fileName, 'recording.mp3');
  // The response can arrive just before the route's finally block completes.
  for (let attempt = 0; attempt < 20 && fs.existsSync(temporaryPath); attempt++) {
    await new Promise(resolve => setTimeout(resolve, 10));
  }
  assert.equal(fs.existsSync(temporaryPath), false);
});

test('failed uploads remove temporary files and do not expose provider error details', async () => {
  let temporaryPath;
  cloudinary.uploader.upload = async path => {
    temporaryPath = path;
    throw new Error('provider failure');
  };
  const response = await upload('photo.png');
  assert.equal(response.status, 500);
  assert.deepEqual(await response.json(), { message: 'Error uploading file' });
  for (let attempt = 0; attempt < 20 && fs.existsSync(temporaryPath); attempt++) {
    await new Promise(resolve => setTimeout(resolve, 10));
  }
  assert.equal(fs.existsSync(temporaryPath), false);
});

test('oversized files are rejected before calling Cloudinary', async () => {
  let called = false;
  cloudinary.uploader.upload = async () => { called = true; };
  const response = await upload('large.png', new Uint8Array(10 * 1024 * 1024 + 1));
  assert.equal(response.status, 413);
  assert.equal(called, false);
});

test('missing attachments return a client error', async () => {
  const response = await fetch(`${base}/files/upload`, { method: 'POST' });
  assert.equal(response.status, 400);
});
