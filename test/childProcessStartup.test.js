const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { waitForChildProcessReadiness, waitForChildProcessStartup } = require('../src/utils/childProcessStartup');

function createChild(pid = 123) {
    const child = new EventEmitter();
    child.pid = pid;
    return child;
}

test('child process startup succeeds only after the readiness window', async () => {
    const result = await waitForChildProcessStartup(createChild(), 5);
    assert.deepEqual(result, { success: true });
});

test('child process startup reports an immediate non-zero exit', async () => {
    const child = createChild();
    const pending = waitForChildProcessStartup(child, 50);
    child.emit('close', 1, null);
    assert.deepEqual(await pending, { success: false, error: 'Process exited during startup with code 1' });
});

test('child process startup reports spawn failures and missing pids', async () => {
    const child = createChild();
    const pending = waitForChildProcessStartup(child, 50);
    child.emit('error', new Error('permission denied'));
    assert.deepEqual(await pending, { success: false, error: 'permission denied' });
    assert.deepEqual(await waitForChildProcessStartup(createChild(null)), { success: false, error: 'Process did not start' });
});

test('child process readiness waits for an explicit ready signal', async () => {
    const child = createChild();
    let markReady;
    const ready = new Promise(resolve => {
        markReady = resolve;
    });
    const pending = waitForChildProcessReadiness(child, ready, 50);
    markReady();
    assert.deepEqual(await pending, { success: true });
});

test('child process readiness fails when the process exits before its signal', async () => {
    const child = createChild();
    const pending = waitForChildProcessReadiness(child, new Promise(() => {}), 50);
    child.emit('close', 1, null);
    assert.deepEqual(await pending, { success: false, error: 'Process exited during startup with code 1' });
});
