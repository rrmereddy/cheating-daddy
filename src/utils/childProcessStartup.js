function waitForChildProcessStartup(child, delayMs = 500) {
    if (!child?.pid) return Promise.resolve({ success: false, error: 'Process did not start' });

    return new Promise(resolve => {
        let settled = false;

        const finish = result => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            child.removeListener('error', onError);
            child.removeListener('close', onClose);
            resolve(result);
        };

        const onError = error => finish({ success: false, error: error.message });
        const onClose = (code, signal) => {
            const detail = signal ? `signal ${signal}` : `code ${code}`;
            finish({ success: false, error: `Process exited during startup with ${detail}` });
        };

        const timer = setTimeout(() => finish({ success: true }), delayMs);
        child.once('error', onError);
        child.once('close', onClose);
    });
}

function waitForChildProcessReadiness(child, readyPromise, timeoutMs = 3000) {
    if (!child?.pid) return Promise.resolve({ success: false, error: 'Process did not start' });

    return new Promise(resolve => {
        let settled = false;

        const finish = result => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            child.removeListener('error', onError);
            child.removeListener('close', onClose);
            resolve(result);
        };

        const onError = error => finish({ success: false, error: error.message });
        const onClose = (code, signal) => {
            const detail = signal ? `signal ${signal}` : `code ${code}`;
            finish({ success: false, error: `Process exited during startup with ${detail}` });
        };

        const timer = setTimeout(() => finish({ success: false, error: 'Process did not become ready' }), timeoutMs);
        child.once('error', onError);
        child.once('close', onClose);
        readyPromise.then(
            () => finish({ success: true }),
            error => finish({ success: false, error: error.message })
        );
    });
}

module.exports = { waitForChildProcessReadiness, waitForChildProcessStartup };
