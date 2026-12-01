let shouldThrow = true;
const originalLog = console.log;

console.log = (...args) => {
    if (shouldThrow) {
        shouldThrow = false;
        throw {};
    }

    return originalLog(...args);
};
